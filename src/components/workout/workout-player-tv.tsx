"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { SetProtocol, UnitPreference, WorkoutSetRow } from "@/types/database";
import type { ActiveWorkoutSession, ExerciseMediaAsset } from "@/types/workout";
import {
  enqueueMutation,
  flushSyncQueue,
  loadActiveDraft,
  saveActiveDraft,
} from "@/lib/offline/session-store";
import {
  formatPreviousSetSummary,
  formatRirLabel,
  formatWeight,
  kgToUnit,
  roundWeight,
  unitToKg,
} from "@/lib/training/metrics";
import { formatDurationSeconds, safeId } from "@/lib/utils";
import { SET_PROTOCOL_SHORT_LABELS } from "@/lib/training/constants";
import { getEffectiveRestSecondsForSet } from "@/lib/training/programs";
import { ExerciseMediaPlayer } from "@/components/exercises/exercise-media-player";
import { playRestAlertBeep } from "@/components/workout/rest-timer-bar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export function WorkoutPlayerTv({
  initialSession,
  initialMediaMap,
  unit,
  defaultRestSeconds,
  fallbackBodyweightKg,
}: {
  initialSession: ActiveWorkoutSession;
  initialMediaMap: Record<string, ExerciseMediaAsset>;
  unit: UnitPreference;
  defaultRestSeconds: number;
  fallbackBodyweightKg: number | null;
}) {
  const router = useRouter();
  const [session, setSession] = React.useState<ActiveWorkoutSession>(initialSession);
  const [exIndex, setExIndex] = React.useState(0);
  const [setIndex, setSetIndex] = React.useState(0);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const [restState, setRestState] = React.useState<{
    active: boolean;
    totalSeconds: number;
    remainingSeconds: number;
    targetEndMs: number | null;
    paused: boolean;
  }>({
    active: false,
    totalSeconds: defaultRestSeconds,
    remainingSeconds: 0,
    targetEndMs: null,
    paused: false,
  });

  const bodyweightKg = session.bodyweight_kg_snapshot ?? fallbackBodyweightKg;

  // Hidratar borrador local si existe
  React.useEffect(() => {
    void (async () => {
      const draft = await loadActiveDraft(initialSession.id);
      if (draft?.dirty && draft.session.exercises.length > 0) {
        setSession(draft.session);
      }
      // Ubicar automáticamente la primera serie pendiente
      const targetSession = draft?.dirty ? draft.session : initialSession;
      for (let i = 0; i < targetSession.exercises.length; i += 1) {
        const sIdx = targetSession.exercises[i].sets.findIndex((s) => !s.is_completed);
        if (sIdx !== -1) {
          setExIndex(i);
          setSetIndex(sIdx);
          return;
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSession.id]);

  // Mantener pantalla encendida (Wake Lock API) para TV/Tablet
  React.useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    if ("wakeLock" in navigator) {
      (
        navigator as unknown as {
          wakeLock: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
        }
      ).wakeLock
        .request("screen")
        .then((res) => {
          lock = res;
        })
        .catch(() => undefined);
    }
    return () => {
      void lock?.release().catch(() => undefined);
    };
  }, []);

  React.useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Countdown del descanso gigante
  React.useEffect(() => {
    if (!restState.active || restState.paused || !restState.targetEndMs) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((restState.targetEndMs! - Date.now()) / 1000));
      if (rem <= 0) {
        playRestAlertBeep();
        setRestState((prev) => ({
          ...prev,
          active: false,
          remainingSeconds: 0,
          targetEndMs: null,
        }));
      } else {
        setRestState((prev) => ({ ...prev, remainingSeconds: rem }));
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [restState.active, restState.paused, restState.targetEndMs]);

  const currentExercise = session.exercises[exIndex] ?? null;
  const currentSet = currentExercise?.sets[setIndex] ?? null;
  const nextExercise = session.exercises[exIndex + 1] ?? null;

  const persistSet = React.useCallback(
    async (updated: WorkoutSetRow) => {
      await enqueueMutation({
        id: safeId("mut"),
        sessionId: session.id,
        type: "upsert_set",
        payload: { row: updated },
        createdAt: new Date().toISOString(),
        attempts: 0,
      });
      if (navigator.onLine) {
        const supabase = createClient();
        await flushSyncQueue(supabase, session.id);
      }
    },
    [session.id]
  );

  const toggleFullscreen = React.useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignorado si el navegador restringe Fullscreen
    }
  }, []);

  const advanceSet = React.useCallback(
    (direction: -1 | 1) => {
      if (session.exercises.length === 0) return;
      let nextEx = exIndex;
      let nextSet = setIndex + direction;

      if (direction === 1) {
        const len = session.exercises[exIndex]?.sets.length ?? 0;
        if (nextSet >= len) {
          if (exIndex + 1 < session.exercises.length) {
            nextEx = exIndex + 1;
            nextSet = 0;
          } else {
            nextSet = Math.max(0, len - 1);
          }
        }
      } else if (nextSet < 0) {
        if (exIndex > 0) {
          nextEx = exIndex - 1;
          nextSet = Math.max(0, session.exercises[nextEx].sets.length - 1);
        } else {
          nextSet = 0;
        }
      }

      setExIndex(nextEx);
      setSetIndex(nextSet);
    },
    [exIndex, setIndex, session.exercises]
  );

  const adjustLoad = React.useCallback(
    (direction: -1 | 1) => {
      if (!currentExercise || !currentSet) return;
      const tracking = currentExercise.exercise.tracking_type;
      const step = unit === "lb" ? 5 : 2.5;
      let updated: WorkoutSetRow | null = null;

      if (
        tracking === "weight_reps" ||
        tracking === "weighted_bodyweight_reps" ||
        tracking === "assisted_bodyweight_reps"
      ) {
        const raw =
          tracking === "weight_reps"
            ? currentSet.weight_kg
            : tracking === "weighted_bodyweight_reps"
              ? currentSet.added_weight_kg
              : currentSet.assisted_weight_kg;
        const nextDisplay = Math.max(
          0,
          roundWeight(kgToUnit(raw ?? 0, unit) + direction * step, 0.5)
        );
        const nextKg = Math.round(unitToKg(nextDisplay, unit) * 100) / 100;
        updated = {
          ...currentSet,
          weight_kg: tracking === "weight_reps" ? nextKg : currentSet.weight_kg,
          added_weight_kg:
            tracking === "weighted_bodyweight_reps"
              ? nextKg
              : currentSet.added_weight_kg,
          assisted_weight_kg:
            tracking === "assisted_bodyweight_reps"
              ? nextKg
              : currentSet.assisted_weight_kg,
          updated_at: new Date().toISOString(),
        };
      } else if (tracking === "bodyweight_reps") {
        updated = {
          ...currentSet,
          reps: Math.max(0, (currentSet.reps ?? 0) + direction),
          updated_at: new Date().toISOString(),
        };
      } else {
        updated = {
          ...currentSet,
          duration_seconds: Math.max(0, (currentSet.duration_seconds ?? 0) + direction * 15),
          updated_at: new Date().toISOString(),
        };
      }

      if (!updated) return;
      const nextSession: ActiveWorkoutSession = {
        ...session,
        exercises: session.exercises.map((se, i) =>
          i === exIndex
            ? {
                ...se,
                sets: se.sets.map((s, j) => (j === setIndex ? updated! : s)),
              }
            : se
        ),
      };
      setSession(nextSession);
      void saveActiveDraft({
        session: nextSession,
        updatedAt: new Date().toISOString(),
        dirty: true,
      });
      void persistSet(updated);
    },
    [currentExercise, currentSet, exIndex, setIndex, session, unit, persistSet]
  );

  const completeCurrentSet = React.useCallback(() => {
    if (!currentExercise || !currentSet) return;
    const now = new Date().toISOString();
    const updated: WorkoutSetRow = {
      ...currentSet,
      is_completed: true,
      completed_at: now,
      updated_at: now,
    };
    const nextSession: ActiveWorkoutSession = {
      ...session,
      exercises: session.exercises.map((se, i) =>
        i === exIndex
          ? {
              ...se,
              sets: se.sets.map((s, j) => (j === setIndex ? updated : s)),
            }
          : se
      ),
    };
    setSession(nextSession);
    void saveActiveDraft({ session: nextSession, updatedAt: now, dirty: true });
    void persistSet(updated);

    const restSec = getEffectiveRestSecondsForSet({
      setProtocol: (currentExercise.set_protocol ?? "standard") as SetProtocol,
      setNumber: currentSet.set_number,
      totalSets: currentExercise.sets.length,
      targetRestSeconds: currentExercise.target_rest_seconds,
      defaultRestSeconds,
    });
    setRestState({
      active: true,
      totalSeconds: restSec,
      remainingSeconds: restSec,
      targetEndMs: Date.now() + restSec * 1000,
      paused: false,
    });
    advanceSet(1);
  }, [
    currentExercise,
    currentSet,
    exIndex,
    setIndex,
    session,
    defaultRestSeconds,
    persistSet,
    advanceSet,
  ]);

  // Atajos de teclado completos para laptop, PC o teclado inalámbrico en TV
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (restState.active) {
          setRestState((prev) => ({
            ...prev,
            paused: !prev.paused,
            targetEndMs: prev.paused
              ? Date.now() + prev.remainingSeconds * 1000
              : null,
          }));
        } else {
          completeCurrentSet();
        }
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        advanceSet(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        advanceSet(-1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setExIndex((i) => Math.max(0, i - 1));
        setSetIndex(0);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setExIndex((i) => Math.min(Math.max(0, session.exercises.length - 1), i + 1));
        setSetIndex(0);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        adjustLoad(1);
      } else if (event.key === "-") {
        event.preventDefault();
        adjustLoad(-1);
      } else if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        setRestState((prev) => ({ ...prev, active: false, targetEndMs: null }));
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        void toggleFullscreen();
      } else if (event.key === "Escape" && !document.fullscreenElement) {
        router.push(`/entrenar/${session.id}`);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    restState.active,
    completeCurrentSet,
    advanceSet,
    adjustLoad,
    toggleFullscreen,
    router,
    session.id,
    session.exercises.length,
  ]);

  if (!currentExercise || !currentSet) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-8 text-center">
        <h1 className="text-3xl font-bold text-text-primary">
          Añade ejercicios para usar el Modo Pantalla Grande
        </h1>
        <Button size="xl" className="mt-6" asChild>
          <Link href={`/entrenar/${session.id}`}>Volver al entrenamiento</Link>
        </Button>
      </div>
    );
  }

  const prevSnapshot = currentExercise.previousSets[setIndex];
  const prevSummary = formatPreviousSetSummary(
    prevSnapshot,
    currentExercise.exercise.tracking_type,
    unit,
    bodyweightKg
  );

  const tracking = currentExercise.exercise.tracking_type;
  const loadLabel =
    tracking === "weight_reps"
      ? formatWeight(currentSet.weight_kg ?? 0, unit)
      : tracking === "weighted_bodyweight_reps"
        ? `PC + ${formatWeight(currentSet.added_weight_kg ?? 0, unit)}`
        : tracking === "assisted_bodyweight_reps"
          ? `-${formatWeight(currentSet.assisted_weight_kg ?? 0, unit)} asist.`
          : tracking === "bodyweight_reps"
            ? "Peso corporal"
            : formatDurationSeconds(currentSet.duration_seconds ?? 0);

  const targetText =
    tracking === "duration_only" || tracking === "distance_duration"
      ? `Objetivo: ${formatDurationSeconds(currentExercise.target_duration_seconds ?? currentSet.duration_seconds ?? 60)}`
      : `Objetivo: ${currentExercise.target_reps_min ?? currentSet.reps ?? "—"}${
          currentExercise.target_reps_max &&
          currentExercise.target_reps_max !== currentExercise.target_reps_min
            ? `–${currentExercise.target_reps_max}`
            : ""
        } reps${
          currentExercise.target_rir !== null
            ? ` · RIR ${formatRirLabel(currentExercise.target_rir)}`
            : ""
        }`;

  const restProgress = restState.active
    ? Math.max(
        0,
        Math.min(
          100,
          ((Math.max(1, restState.totalSeconds) - restState.remainingSeconds) /
            Math.max(1, restState.totalSeconds)) *
            100
        )
      )
    : 0;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg p-4 sm:p-6 lg:p-8 xl:p-10">
      {/* Encabezado limpio TV */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Badge variant="accent" className="px-3 py-1 text-sm">
            Ejercicio {exIndex + 1} / {session.exercises.length}
          </Badge>
          <span className="hidden text-sm font-medium text-text-secondary sm:inline">
            {session.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={toggleFullscreen}>
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" /> Salir pantalla completa
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" /> Pantalla completa (F)
              </>
            )}
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/entrenar/${session.id}`}>
              <X className="h-4 w-4" />
              Salir (Esc)
            </Link>
          </Button>
        </div>
      </header>

      {/* Zona principal: 55-60% animación 3D + 40-45% tipografía gigante */}
      <main className="my-6 grid flex-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <ExerciseMediaPlayer
            exerciseId={currentExercise.exercise.id}
            exerciseName={currentExercise.exercise.name_es}
            primaryMuscle={currentExercise.exercise.primary_muscle}
            secondaryMuscles={currentExercise.exercise.secondary_muscles ?? []}
            executionCues={currentExercise.exercise.execution_cues ?? []}
            anatomyReferenceUrl={currentExercise.exercise.anatomy_reference_url}
            media={initialMediaMap[currentExercise.exercise.id]}
            showCuesInFallback
            priority
          />
        </div>

        <div className="flex flex-col justify-center gap-5 lg:col-span-5">
          {restState.active ? (
            <div className="space-y-5 rounded-3xl border border-accent/50 bg-surface p-6 sm:p-8 text-center">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">
                {restState.paused ? "Descanso en pausa" : "Descanso"}
              </p>
              <p className="text-7xl font-black tracking-tight text-accent tabular-nums sm:text-8xl">
                {formatDurationSeconds(restState.remainingSeconds)}
              </p>
              <Progress value={restProgress} className="h-3" />
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() =>
                    setRestState((prev) => ({
                      ...prev,
                      paused: !prev.paused,
                      targetEndMs: prev.paused
                        ? Date.now() + prev.remainingSeconds * 1000
                        : null,
                    }))
                  }
                >
                  {restState.paused ? (
                    <>
                      <Play className="h-5 w-5 fill-current" /> Reanudar (Espacio)
                    </>
                  ) : (
                    <>
                      <Pause className="h-5 w-5" /> Pausar (Espacio)
                    </>
                  )}
                </Button>
                <Button
                  size="lg"
                  onClick={() =>
                    setRestState((prev) => ({
                      ...prev,
                      active: false,
                      targetEndMs: null,
                      remainingSeconds: 0,
                    }))
                  }
                >
                  <SkipForward className="h-5 w-5" />
                  Saltar (S)
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-bold text-accent tabular-nums sm:text-xl">
                    Serie {currentSet.set_number} de {currentExercise.sets.length}
                    {currentSet.is_completed ? " · Completada" : ""}
                  </p>
                  {currentExercise.set_protocol &&
                  currentExercise.set_protocol !== "standard" ? (
                    <Badge variant="outline" className="border-accent/40 text-accent">
                      {SET_PROTOCOL_SHORT_LABELS[currentExercise.set_protocol]}
                      {currentExercise.set_protocol === "ladder_3_7" ? " · 15s pausa" : ""}
                    </Badge>
                  ) : null}
                  {currentExercise.tempo ? (
                    <Badge variant="outline">Tempo {currentExercise.tempo}</Badge>
                  ) : null}
                  {currentExercise.target_weight_kg !== null &&
                  currentExercise.target_weight_kg !== undefined ? (
                    <Badge variant="outline" className="tabular-nums">
                      Obj: {formatWeight(currentExercise.target_weight_kg, unit)}
                    </Badge>
                  ) : null}
                </div>
                <h1 className="mt-1 text-3xl font-black tracking-tight text-text-primary leading-[1.08] sm:text-4xl xl:text-5xl">
                  {currentExercise.exercise.name_es}
                </h1>
                <p className="mt-2 text-lg font-medium text-text-secondary sm:text-xl tabular-nums">
                  {targetText}
                </p>
              </div>

              <div className="rounded-3xl border border-border-strong bg-surface p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Carga actual
                    </p>
                    <p className="mt-1 text-4xl font-black text-text-primary tabular-nums sm:text-5xl">
                      {loadLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={() => adjustLoad(-1)}
                      aria-label="Reducir carga"
                    >
                      <Minus className="h-5 w-5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={() => adjustLoad(1)}
                      aria-label="Aumentar carga"
                    >
                      <Plus className="h-5 w-5" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm text-text-secondary tabular-nums">
                  <span>
                    Anterior:{" "}
                    <strong className="text-text-primary">{prevSummary}</strong>
                  </span>
                  {currentSet.reps !== null ? (
                    <span>
                      Reps: <strong className="text-text-primary">{currentSet.reps}</strong>
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="xl"
                  className="flex-1 text-lg font-bold"
                  onClick={completeCurrentSet}
                >
                  <Check className="h-6 w-6 stroke-[3]" />
                  Completar serie (Espacio)
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => advanceSet(-1)}
                  disabled={exIndex === 0 && setIndex === 0}
                >
                  <ChevronLeft className="h-5 w-5" />
                  Anterior
                </Button>
                <Button variant="secondary" size="lg" onClick={() => advanceSet(1)}>
                  Siguiente
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </div>
          )}

          {/* Vista previa compacta del siguiente ejercicio */}
          {nextExercise ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Siguiente ejercicio
                </p>
                <p className="truncate text-base font-semibold text-text-primary">
                  {nextExercise.exercise.name_es}
                </p>
              </div>
              <Badge variant="outline" className="shrink-0 tabular-nums">
                {nextExercise.sets.length} series
              </Badge>
            </div>
          ) : null}
        </div>
      </main>

      {/* Leyenda discreta de atajos de teclado */}
      <footer className="hidden md:flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-border pt-4 text-xs text-text-muted">
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            Espacio
          </kbd>{" "}
          Completar / Pausar timer
        </span>
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            ← →
          </kbd>{" "}
          Serie
        </span>
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            ↑ ↓
          </kbd>{" "}
          Ejercicio
        </span>
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            + / -
          </kbd>{" "}
          Ajustar peso
        </span>
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            S
          </kbd>{" "}
          Saltar descanso
        </span>
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            F
          </kbd>{" "}
          Pantalla completa
        </span>
        <span>
          <kbd className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-text-primary">
            Esc
          </kbd>{" "}
          Salir
        </span>
      </footer>
    </div>
  );
}

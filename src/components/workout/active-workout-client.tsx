"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudOff,
  Flame,
  MonitorPlay,
  Plus,
  RefreshCw,
  Repeat2,
  ShieldAlert,
  SmilePlus,
  Trash2,
  Wifi,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  ExerciseRow,
  SetProtocol,
  UnitPreference,
  WorkoutSessionRow,
  WorkoutSetRow,
} from "@/types/database";
import type {
  ActiveWorkoutSession,
  ExerciseMediaAsset,
  SessionExerciseWithDetail,
  SyncMutationType,
} from "@/types/workout";
import {
  clearActiveDraft,
  enqueueMutation,
  flushSyncQueue,
  listPendingMutations,
  loadActiveDraft,
  saveActiveDraft,
} from "@/lib/offline/session-store";
import { fetchPreviousSetsForExercise } from "@/services/workouts/sessions";
import {
  MODALITY_LABELS,
  SESSION_TYPE_LABELS,
  SET_PROTOCOL_SHORT_LABELS,
  SUPERSET_GROUPS,
  getFeelingLabel,
} from "@/lib/training/constants";
import { formatDurationSeconds, safeId } from "@/lib/utils";
import { formatWeight, getSetVolumeKg, kgToUnit } from "@/lib/training/metrics";
import { getEffectiveRestSecondsForSet } from "@/lib/training/programs";
import { ExerciseMediaPlayer } from "@/components/exercises/exercise-media-player";
import { ExercisePickerDialog } from "@/components/workout/exercise-picker-dialog";
import { FeelingsDialog } from "@/components/workout/feelings-dialog";
import { RestTimerBar, playRestAlertBeep } from "@/components/workout/rest-timer-bar";
import { SetRow } from "@/components/workout/set-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

export function ActiveWorkoutClient({
  initialSession,
  allExercises,
  initialMediaMap,
  unit,
  defaultRestSeconds,
  fallbackBodyweightKg,
}: {
  initialSession: ActiveWorkoutSession;
  allExercises: ExerciseRow[];
  initialMediaMap: Record<string, ExerciseMediaAsset>;
  unit: UnitPreference;
  defaultRestSeconds: number;
  fallbackBodyweightKg: number | null;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [session, setSession] = React.useState<ActiveWorkoutSession>(initialSession);
  const [mediaMap, setMediaMap] =
    React.useState<Record<string, ExerciseMediaAsset>>(initialMediaMap);
  const [focusedExId, setFocusedExId] = React.useState<string | null>(
    initialSession.exercises[0]?.id ?? null
  );
  const online = React.useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
      };
    },
    () => navigator.onLine,
    () => true
  );
  const [pendingCount, setPendingCount] = React.useState(0);
  const [syncing, setSyncing] = React.useState(false);

  const [pickerMode, setPickerMode] = React.useState<"add" | "replace" | null>(null);
  const [replaceTargetId, setReplaceTargetId] = React.useState<string | null>(null);
  const [feelingsOpen, setFeelingsOpen] = React.useState(false);
  const [feelingsMode, setFeelingsMode] = React.useState<"edit" | "finish">("edit");
  const [guidelinesOpen, setGuidelinesOpen] = React.useState(
    Boolean(initialSession.warmup_notes || initialSession.safety_notes)
  );

  // Cronómetro total de la sesión (puro para sesiones completadas; actualizado por efecto en activas)
  const [elapsedSeconds, setElapsedSeconds] = React.useState(() => {
    if (!initialSession.ended_at) return 0;
    const start = new Date(initialSession.started_at).getTime();
    const end = new Date(initialSession.ended_at).getTime();
    return Math.max(0, Math.floor((end - start) / 1000));
  });

  // Temporizador de descanso basado en timestamp objetivo (evita deriva en móvil)
  const [restState, setRestState] = React.useState<{
    active: boolean;
    totalSeconds: number;
    remainingSeconds: number;
    targetEndMs: number | null;
    paused: boolean;
  }>({
    active: false,
    totalSeconds: defaultRestSeconds,
    remainingSeconds: defaultRestSeconds,
    targetEndMs: null,
    paused: false,
  });
  const [soundEnabled, setSoundEnabled] = React.useState(true);

  const bodyweightKg = session.bodyweight_kg_snapshot ?? fallbackBodyweightKg;

  // Hidratar borrador local más reciente si hay cambios sin sincronizar
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      const [draft, pending] = await Promise.all([
        loadActiveDraft(initialSession.id),
        listPendingMutations(initialSession.id),
      ]);
      if (!mounted) return;
      setPendingCount(pending.length);
      if (draft && draft.dirty && pending.length > 0) {
        setSession(draft.session);
        setFocusedExId(draft.session.exercises[0]?.id ?? null);
        toast({
          title: "Borrador local recuperado",
          description: `Hay ${pending.length} cambios pendientes de sincronizar.`,
          variant: "warning",
        });
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSession.id]);

  // Guardar borrador local en cada cambio
  React.useEffect(() => {
    void saveActiveDraft({
      session,
      updatedAt: new Date().toISOString(),
      dirty: pendingCount > 0,
    });
  }, [session, pendingCount]);

  // Sincronización automática al recuperar señal
  const runSync = React.useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    try {
      const supabase = createClient();
      const { flushed, remaining } = await flushSyncQueue(supabase, session.id);
      setPendingCount(remaining);
      if (flushed > 0 && remaining === 0) {
        toast({
          title: "Sincronizado con la nube",
          description: "Todos tus registros están respaldados en Supabase.",
          variant: "success",
        });
      }
    } finally {
      setSyncing(false);
    }
  }, [session.id, toast]);

  React.useEffect(() => {
    const onOnline = () => {
      void runSync();
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
    };
  }, [runSync]);

  // Cronómetro de duración de sesión
  React.useEffect(() => {
    if (session.status === "completed") return;
    const updateElapsed = () => {
      const start = new Date(session.started_at).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    const immediate = window.setTimeout(updateElapsed, 0);
    const timer = window.setInterval(updateElapsed, 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(timer);
    };
  }, [session.started_at, session.status]);

  // Intervalo de temporizador de descanso
  React.useEffect(() => {
    if (!restState.active || restState.paused || !restState.targetEndMs) return;
    const tick = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((restState.targetEndMs! - Date.now()) / 1000));
      if (rem <= 0) {
        setRestState((prev) => ({
          ...prev,
          active: false,
          remainingSeconds: 0,
          targetEndMs: null,
        }));
        if (soundEnabled) playRestAlertBeep();
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate?.([180, 80, 180]);
        }
        toast({
          title: "Descanso terminado",
          description: "Momento de iniciar la siguiente serie.",
          variant: "default",
        });
      } else {
        setRestState((prev) => ({ ...prev, remainingSeconds: rem }));
      }
    }, 250);
    return () => window.clearInterval(tick);
  }, [restState.active, restState.paused, restState.targetEndMs, soundEnabled, toast]);

  const queueAndFlush = React.useCallback(
    async (type: SyncMutationType, payload: Record<string, unknown>) => {
      await enqueueMutation({
        id: safeId("mut"),
        sessionId: session.id,
        type,
        payload,
        createdAt: new Date().toISOString(),
        attempts: 0,
      });
      if (navigator.onLine) {
        const supabase = createClient();
        const { remaining } = await flushSyncQueue(supabase, session.id);
        setPendingCount(remaining);
      } else {
        const pending = await listPendingMutations(session.id);
        setPendingCount(pending.length);
      }
    },
    [session.id]
  );

  const startRestTimer = React.useCallback(
    (seconds: number) => {
      const safeSec = Math.max(5, seconds || defaultRestSeconds);
      setRestState(() => ({
        active: true,
        totalSeconds: safeSec,
        remainingSeconds: safeSec,
        targetEndMs: Date.now() + safeSec * 1000,
        paused: false,
      }));
    },
    [defaultRestSeconds]
  );

  const adjustRest = (delta: number) => {
    setRestState((prev) => {
      const nextRem = Math.max(0, prev.remainingSeconds + delta);
      const nextTotal = Math.max(prev.totalSeconds, nextRem);
      return {
        ...prev,
        remainingSeconds: nextRem,
        totalSeconds: nextTotal,
        targetEndMs: prev.paused ? null : Date.now() + nextRem * 1000,
      };
    });
  };

  const togglePauseRest = () => {
    setRestState((prev) => {
      if (prev.paused) {
        return {
          ...prev,
          paused: false,
          targetEndMs: Date.now() + prev.remainingSeconds * 1000,
        };
      }
      return { ...prev, paused: true, targetEndMs: null };
    });
  };

  // Debounce para escritura de series en red
  const setWriteTimers = React.useRef<Map<string, number>>(new Map());

  const persistSetDebounced = (row: WorkoutSetRow) => {
    const prev = setWriteTimers.current.get(row.id);
    if (prev) window.clearTimeout(prev);
    const timer = window.setTimeout(() => {
      void queueAndFlush("upsert_set", { row });
      setWriteTimers.current.delete(row.id);
    }, 350);
    setWriteTimers.current.set(row.id, timer);
  };

  const handleUpdateSet = (
    seId: string,
    setId: string,
    patch: Partial<WorkoutSetRow>,
    immediate = false
  ) => {
    let updatedRow: WorkoutSetRow | null = null;
    setSession((prev) => ({
      ...prev,
      exercises: prev.exercises.map((se) => {
        if (se.id !== seId) return se;
        return {
          ...se,
          sets: se.sets.map((s) => {
            if (s.id !== setId) return s;
            updatedRow = {
              ...s,
              ...patch,
              updated_at: new Date().toISOString(),
            };
            return updatedRow;
          }),
        };
      }),
    }));

    if (updatedRow) {
      if (immediate) {
        void queueAndFlush("upsert_set", { row: updatedRow });
      } else {
        persistSetDebounced(updatedRow);
      }
    }
  };

  const handleToggleComplete = (se: SessionExerciseWithDetail, set: WorkoutSetRow) => {
    const nextCompleted = !set.is_completed;
    setFocusedExId(se.id);
    handleUpdateSet(
      se.id,
      set.id,
      {
        is_completed: nextCompleted,
        completed_at: nextCompleted ? new Date().toISOString() : null,
      },
      true
    );
    if (nextCompleted) {
      startRestTimer(
        getEffectiveRestSecondsForSet({
          setProtocol: (se.set_protocol ?? "standard") as SetProtocol,
          setNumber: set.set_number,
          totalSets: se.sets.length,
          targetRestSeconds: se.target_rest_seconds,
          defaultRestSeconds,
        })
      );
    }
  };

  const handleAddSet = (se: SessionExerciseWithDetail) => {
    const lastSet = se.sets[se.sets.length - 1];
    const now = new Date().toISOString();
    const newSet: WorkoutSetRow = {
      id: safeId("set"),
      session_exercise_id: se.id,
      set_number: se.sets.length + 1,
      set_type: "working",
      weight_kg: lastSet?.weight_kg ?? null,
      added_weight_kg: lastSet?.added_weight_kg ?? null,
      assisted_weight_kg: lastSet?.assisted_weight_kg ?? null,
      reps: lastSet?.reps ?? se.target_reps_min ?? null,
      duration_seconds: lastSet?.duration_seconds ?? se.target_duration_seconds ?? null,
      distance_km: lastSet?.distance_km ?? null,
      rir: lastSet?.rir ?? se.target_rir ?? 2,
      rpe: lastSet?.rpe ?? null,
      rest_seconds_actual: null,
      is_completed: false,
      completed_at: null,
      set_notes: null,
      created_at: now,
      updated_at: now,
    };

    setSession((prev) => ({
      ...prev,
      exercises: prev.exercises.map((item) =>
        item.id === se.id ? { ...item, sets: [...item.sets, newSet] } : item
      ),
    }));
    void queueAndFlush("upsert_set", { row: newSet });
  };

  const handleDeleteSet = (seId: string, setId: string) => {
    setSession((prev) => ({
      ...prev,
      exercises: prev.exercises.map((item) => {
        if (item.id !== seId) return item;
        const remaining = item.sets
          .filter((s) => s.id !== setId)
          .map((s, idx) => ({ ...s, set_number: idx + 1 }));
        return { ...item, sets: remaining };
      }),
    }));
    void queueAndFlush("delete_set", { setId });
  };

  const ensureMediaLoaded = async (exerciseId: string) => {
    if (mediaMap[exerciseId]) return;
    try {
      const res = await fetch(`/api/exercises/${encodeURIComponent(exerciseId)}/media`);
      if (res.ok) {
        const asset = (await res.json()) as ExerciseMediaAsset;
        setMediaMap((prev) => ({ ...prev, [exerciseId]: asset }));
      }
    } catch {
      // Fallback automático
    }
  };

  const handlePickExercise = async (exercise: ExerciseRow) => {
    void ensureMediaLoaded(exercise.id);

    if (pickerMode === "replace" && replaceTargetId) {
      let prevSets = [] as SessionExerciseWithDetail["previousSets"];
      if (navigator.onLine) {
        const supabase = createClient();
        prevSets = await fetchPreviousSetsForExercise(supabase, exercise.id, session.id);
      }
      setSession((prev) => ({
        ...prev,
        exercises: prev.exercises.map((se) =>
          se.id === replaceTargetId
            ? { ...se, exercise_id: exercise.id, exercise, previousSets: prevSets }
            : se
        ),
      }));
      void queueAndFlush("replace_session_exercise", {
        sessionExerciseId: replaceTargetId,
        exerciseId: exercise.id,
      });
      toast({
        title: "Ejercicio sustituido",
        description: `Ahora registras ${exercise.name_es}.`,
        variant: "success",
      });
      setReplaceTargetId(null);
      setPickerMode(null);
      return;
    }

    // Añadir nuevo ejercicio
    const now = new Date().toISOString();
    const newSeId = safeId("se");
    const orderIndex = session.exercises.length;
    const isTime =
      exercise.tracking_type === "duration_only" ||
      exercise.tracking_type === "distance_duration";

    let prevSets = [] as SessionExerciseWithDetail["previousSets"];
    if (navigator.onLine) {
      const supabase = createClient();
      prevSets = await fetchPreviousSetsForExercise(supabase, exercise.id, session.id);
    }

    const firstSet: WorkoutSetRow = {
      id: safeId("set"),
      session_exercise_id: newSeId,
      set_number: 1,
      set_type: "working",
      weight_kg: exercise.tracking_type === "weight_reps" ? (prevSets[0]?.weightKg ?? null) : null,
      added_weight_kg:
        exercise.tracking_type === "weighted_bodyweight_reps"
          ? (prevSets[0]?.addedWeightKg ?? 0)
          : null,
      assisted_weight_kg:
        exercise.tracking_type === "assisted_bodyweight_reps"
          ? (prevSets[0]?.assistedWeightKg ?? 0)
          : null,
      reps: isTime ? null : (prevSets[0]?.reps ?? 8),
      duration_seconds: isTime ? (prevSets[0]?.durationSeconds ?? 60) : null,
      distance_km:
        exercise.tracking_type === "distance_duration"
          ? (prevSets[0]?.distanceKm ?? null)
          : null,
      rir: prevSets[0]?.rir ?? 2,
      rpe: 8,
      rest_seconds_actual: null,
      is_completed: false,
      completed_at: null,
      set_notes: null,
      created_at: now,
      updated_at: now,
    };

    const newSe: SessionExerciseWithDetail = {
      id: newSeId,
      session_id: session.id,
      exercise_id: exercise.id,
      order_index: orderIndex,
      superset_group: null,
      target_rest_seconds: defaultRestSeconds,
      target_reps_min: isTime ? null : 8,
      target_reps_max: isTime ? null : 12,
      target_rir: 2,
      target_duration_seconds: isTime ? 60 : null,
      notes: null,
      created_at: now,
      exercise,
      sets: [firstSet],
      previousSets: prevSets,
    };

    setSession((prev) => ({
      ...prev,
      exercises: [...prev.exercises, newSe],
    }));
    setFocusedExId(newSeId);
    setPickerMode(null);

    await queueAndFlush("add_session_exercise", {
      row: {
        id: newSeId,
        session_id: session.id,
        exercise_id: exercise.id,
        order_index: orderIndex,
        superset_group: null,
        target_rest_seconds: defaultRestSeconds,
        target_reps_min: isTime ? null : 8,
        target_reps_max: isTime ? null : 12,
        target_rir: 2,
        target_duration_seconds: isTime ? 60 : null,
        notes: null,
      },
    });
    await queueAndFlush("upsert_set", { row: firstSet });
  };

  const handleMoveExercise = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= session.exercises.length) return;
    const next = [...session.exercises];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reindexed = next.map((item, idx) => ({ ...item, order_index: idx }));
    setSession((prev) => ({ ...prev, exercises: reindexed }));
    void queueAndFlush("reorder_session_exercises", {
      items: reindexed.map((item) => ({ id: item.id, order_index: item.order_index })),
    });
  };

  const handleDeleteExercise = (seId: string) => {
    if (!window.confirm("¿Quitar este ejercicio y sus series de la sesión?")) return;
    setSession((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((item) => item.id !== seId),
    }));
    void queueAndFlush("delete_session_exercise", { sessionExerciseId: seId });
  };

  const handleUpdateExerciseMeta = (
    seId: string,
    patch: Partial<
      Pick<SessionExerciseWithDetail, "superset_group" | "notes" | "target_rest_seconds">
    >
  ) => {
    setSession((prev) => ({
      ...prev,
      exercises: prev.exercises.map((item) =>
        item.id === seId ? { ...item, ...patch } : item
      ),
    }));
    void queueAndFlush("update_session_exercise", {
      sessionExerciseId: seId,
      patch,
    });
  };

  const handleSaveFeelings = async (
    patch: Partial<WorkoutSessionRow>,
    shouldComplete: boolean
  ) => {
    const finalPatch: Partial<WorkoutSessionRow> = {
      ...patch,
      ...(shouldComplete
        ? {
            status: "completed",
            ended_at: new Date().toISOString(),
          }
        : {}),
    };

    setSession((prev) => ({ ...prev, ...finalPatch }));
    await queueAndFlush("update_session", { patch: finalPatch });

    if (shouldComplete) {
      await clearActiveDraft(session.id);
      toast({
        title: "Entrenamiento completado",
        description: "Excelente trabajo. Tus datos ya están en Progreso y Exportar PDF.",
        variant: "success",
      });
      router.push("/hoy");
      router.refresh();
    } else {
      toast({ title: "Sensaciones guardadas", variant: "success" });
    }
  };

  const focusedExercise =
    session.exercises.find((se) => se.id === focusedExId) ?? session.exercises[0] ?? null;

  const stats = React.useMemo(() => {
    let completedSets = 0;
    let totalVolumeKg = 0;
    for (const se of session.exercises) {
      for (const s of se.sets) {
        if (!s.is_completed) continue;
        completedSets += 1;
        if (s.set_type !== "warmup") {
          totalVolumeKg += getSetVolumeKg(se.exercise.tracking_type, s, bodyweightKg);
        }
      }
    }
    return {
      completedSets,
      totalVolumeDisplay: Math.round(kgToUnit(totalVolumeKg, unit)),
    };
  }, [session.exercises, bodyweightKg, unit]);

  return (
    <div className="space-y-5 pb-28">
      {/* Barra superior del entrenamiento activo */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">
                {session.status === "completed" ? "Completada" : "En curso"}
              </Badge>
              <Badge>{SESSION_TYPE_LABELS[session.session_type]}</Badge>
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium ${
                  !online
                    ? "bg-warning-soft text-warning"
                    : pendingCount > 0
                      ? "bg-info-soft text-info"
                      : "bg-success-soft text-success"
                }`}
              >
                {!online ? (
                  <>
                    <CloudOff className="h-3 w-3" /> Sin red (borrador local)
                  </>
                ) : pendingCount > 0 ? (
                  <>
                    <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
                    {pendingCount} pendiente{pendingCount > 1 ? "s" : ""}
                  </>
                ) : (
                  <>
                    <Wifi className="h-3 w-3" /> Guardado
                  </>
                )}
              </span>
            </div>

            <h1 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
              {session.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary tabular-nums">
              <span>
                Tiempo:{" "}
                <strong className="text-text-primary">
                  {formatDurationSeconds(elapsedSeconds)}
                </strong>
              </span>
              <span>
                Series:{" "}
                <strong className="text-text-primary">{stats.completedSets}</strong>
              </span>
              <span>
                Volumen:{" "}
                <strong className="text-text-primary">
                  {stats.totalVolumeDisplay.toLocaleString("es-ES")} {unit}
                </strong>
              </span>
              {session.overall_feeling ? (
                <span>
                  Sensación:{" "}
                  <strong className="text-accent">
                    {getFeelingLabel(session.overall_feeling)}
                  </strong>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" asChild>
              <Link href={`/entrenar/${session.id}/pantalla-grande`}>
                <MonitorPlay className="h-4 w-4 text-accent" />
                Modo Pantalla Grande
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFeelingsMode("edit");
                setFeelingsOpen(true);
              }}
            >
              <SmilePlus className="h-4 w-4" />
              Sensaciones
            </Button>
            {session.status !== "completed" ? (
              <Button
                onClick={() => {
                  setFeelingsMode("finish");
                  setFeelingsOpen(true);
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                Finalizar
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Pauta del día: Calentamiento y Semáforo de seguridad */}
      {session.warmup_notes || session.safety_notes ? (
        <div className="rounded-2xl border border-warning/30 bg-surface p-4">
          <button
            type="button"
            onClick={() => setGuidelinesOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
              <ShieldAlert className="h-4 w-4 text-warning" />
              <span>Pauta del día: calentamiento y seguridad</span>
            </div>
            {guidelinesOpen ? (
              <ChevronUp className="h-4 w-4 text-text-muted" />
            ) : (
              <ChevronDown className="h-4 w-4 text-text-muted" />
            )}
          </button>
          {guidelinesOpen ? (
            <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
              {session.warmup_notes ? (
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
                    <Flame className="h-3.5 w-3.5" />
                    Calentamiento
                  </p>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-text-secondary">
                    {session.warmup_notes}
                  </p>
                </div>
              ) : null}
              {session.safety_notes ? (
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Semáforo / Reglas de la sesión
                  </p>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-text-secondary">
                    {session.safety_notes}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Layout responsivo: 1 columna en móvil, 2 columnas en tablet (>=768px) y desktop */}
      <div className="grid gap-5 md:grid-cols-12">
        {/* Columna principal: registro de ejercicios y series */}
        <div className="space-y-4 md:col-span-7 lg:col-span-7">
          {session.exercises.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center space-y-3">
              <p className="text-base font-semibold text-text-primary">
                Tu sesión aún no tiene ejercicios
              </p>
              <p className="text-sm text-text-secondary">
                Añade el primer ejercicio para registrar peso, repeticiones, RIR y ver la
                animación 3D de referencia.
              </p>
              <Button
                onClick={() => {
                  setPickerMode("add");
                  setPickerOpenReset();
                }}
              >
                <Plus className="h-4 w-4" />
                Añadir primer ejercicio
              </Button>
            </div>
          ) : (
            session.exercises.map((se, index) => {
              const isFocused = focusedExercise?.id === se.id;
              return (
                <Card
                  key={se.id}
                  className={`p-4 sm:p-5 transition-colors ${
                    isFocused ? "border-border-strong" : "border-border"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => setFocusedExId(se.id)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {se.superset_group ? (
                          <Badge variant="accent">Superserie {se.superset_group}</Badge>
                        ) : null}
                        {se.set_protocol && se.set_protocol !== "standard" ? (
                          <Badge
                            variant="outline"
                            className="border-warning/40 bg-warning-soft text-warning"
                          >
                            {SET_PROTOCOL_SHORT_LABELS[se.set_protocol]}
                            {se.set_protocol === "ladder_3_7" ? " · 15s micropausa" : ""}
                          </Badge>
                        ) : null}
                        <Badge>{se.exercise.primary_muscle}</Badge>
                        <Badge variant="outline">
                          {MODALITY_LABELS[se.exercise.modality]}
                        </Badge>
                      </div>
                      <h2 className="mt-2 text-lg font-bold text-text-primary leading-snug">
                        {se.exercise.name_es}
                      </h2>
                      <p className="text-xs text-text-muted tabular-nums">
                        Descanso: {se.target_rest_seconds}s
                        {se.target_reps_min
                          ? ` · Obj. ${se.target_reps_min}${
                              se.target_reps_max &&
                              se.target_reps_max !== se.target_reps_min
                                ? `-${se.target_reps_max}`
                                : ""
                            } reps`
                          : ""}
                        {se.target_rir !== null ? ` · RIR ${se.target_rir}` : ""}
                        {se.tempo ? ` · Tempo ${se.tempo}` : ""}
                        {se.target_weight_kg !== null &&
                        se.target_weight_kg !== undefined
                          ? ` · ${
                              se.exercise.tracking_type === "weighted_bodyweight_reps"
                                ? `Lastre obj.: +${formatWeight(se.target_weight_kg, unit)}`
                                : `Carga obj.: ${formatWeight(se.target_weight_kg, unit)}`
                            }`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="iconSm"
                        variant="ghost"
                        onClick={() => handleMoveExercise(index, -1)}
                        disabled={index === 0}
                        aria-label="Mover ejercicio arriba"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="iconSm"
                        variant="ghost"
                        onClick={() => handleMoveExercise(index, 1)}
                        disabled={index === session.exercises.length - 1}
                        aria-label="Mover ejercicio abajo"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setReplaceTargetId(se.id);
                          setPickerMode("replace");
                        }}
                        title="Sustituir ejercicio"
                      >
                        <Repeat2 className="h-4 w-4" />
                        <span className="hidden sm:inline">Cambiar</span>
                      </Button>
                      <Button
                        type="button"
                        size="iconSm"
                        variant="ghost"
                        onClick={() => handleDeleteExercise(se.id)}
                        className="text-danger hover:bg-danger-soft hover:text-danger"
                        aria-label="Eliminar ejercicio"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Controles rápidos de superserie y nota del día */}
                  <div className="mt-3 grid gap-2 sm:grid-cols-4">
                    <Select
                      value={se.superset_group ?? "none"}
                      onValueChange={(v) =>
                        handleUpdateExerciseMeta(se.id, {
                          superset_group: v === "none" ? null : v,
                        })
                      }
                    >
                      <SelectTrigger className="min-h-9 text-xs">
                        <SelectValue placeholder="Superserie" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin superserie</SelectItem>
                        {SUPERSET_GROUPS.map((g) => (
                          <SelectItem key={g} value={g}>
                            Superserie {g}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={se.notes ?? ""}
                      onChange={(e) =>
                        handleUpdateExerciseMeta(se.id, {
                          notes: e.target.value || null,
                        })
                      }
                      placeholder="Nota técnica de hoy..."
                      className="min-h-9 text-xs sm:col-span-3"
                    />
                  </div>

                  {/* Reproductor compacto en móvil (oculto en tablet+ donde vive a la derecha) */}
                  {isFocused ? (
                    <div className="mt-3 md:hidden">
                      <ExerciseMediaPlayer
                        exerciseId={se.exercise.id}
                        exerciseName={se.exercise.name_es}
                        primaryMuscle={se.exercise.primary_muscle}
                        secondaryMuscles={se.exercise.secondary_muscles ?? []}
                        executionCues={se.exercise.execution_cues ?? []}
                        anatomyReferenceUrl={se.exercise.anatomy_reference_url}
                        media={mediaMap[se.exercise.id]}
                        compact
                        showCuesInFallback
                      />
                    </div>
                  ) : null}

                  {/* Lista de series */}
                  <div className="mt-4 space-y-2.5">
                    {se.sets.map((s) => (
                      <SetRow
                        key={s.id}
                        set={s}
                        trackingType={se.exercise.tracking_type}
                        unit={unit}
                        bodyweightKg={bodyweightKg}
                        previousSet={se.previousSets[s.set_number - 1]}
                        isFocused={isFocused}
                        onFocus={() => setFocusedExId(se.id)}
                        onChange={(patch) => handleUpdateSet(se.id, s.id, patch)}
                        onToggleComplete={() => handleToggleComplete(se, s)}
                        onDelete={() => handleDeleteSet(se.id, s.id)}
                      />
                    ))}
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => handleAddSet(se)}
                  >
                    <Plus className="h-4 w-4" />
                    Añadir serie
                  </Button>
                </Card>
              );
            })
          )}

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => {
              setReplaceTargetId(null);
              setPickerMode("add");
            }}
          >
            <Plus className="h-4 w-4" />
            Añadir ejercicio a la sesión
          </Button>
        </div>

        {/* Columna derecha fija en Tablet (>= 768px) y Desktop: animación 3D MoveKit e info */}
        <aside className="hidden md:block md:col-span-5 lg:col-span-5">
          <div className="sticky top-6 space-y-4">
            {focusedExercise ? (
              <Card className="p-5 space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                    Ejercicio activo
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-text-primary leading-snug">
                    {focusedExercise.exercise.name_es}
                  </h3>
                  <p className="text-xs text-text-muted">
                    {focusedExercise.exercise.canonical_name_en}
                  </p>
                </div>

                <ExerciseMediaPlayer
                  exerciseId={focusedExercise.exercise.id}
                  exerciseName={focusedExercise.exercise.name_es}
                  primaryMuscle={focusedExercise.exercise.primary_muscle}
                  secondaryMuscles={focusedExercise.exercise.secondary_muscles ?? []}
                  executionCues={focusedExercise.exercise.execution_cues ?? []}
                  anatomyReferenceUrl={focusedExercise.exercise.anatomy_reference_url}
                  media={mediaMap[focusedExercise.exercise.id]}
                  priority
                />

                {focusedExercise.exercise.execution_cues?.length > 0 ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Tips de ejecución
                    </p>
                    <ul className="space-y-1.5 text-xs text-text-secondary">
                      {focusedExercise.exercise.execution_cues.map((cue, i) => (
                        <li key={i} className="flex items-start gap-2 leading-relaxed">
                          <span className="font-bold text-accent tabular-nums">
                            {i + 1}.
                          </span>
                          <span>{cue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <Button variant="secondary" size="sm" className="w-full" asChild>
                  <Link href={`/ejercicios/${focusedExercise.exercise.id}`}>
                    Ver historial y curva de 1RM
                  </Link>
                </Button>
              </Card>
            ) : (
              <Card className="p-6 text-center text-sm text-text-muted">
                Añade o selecciona un ejercicio para ver su animación 3D de referencia.
              </Card>
            )}
          </div>
        </aside>
      </div>

      {/* Barra fija del temporizador de descanso */}
      {restState.active ? (
        <RestTimerBar
          totalSeconds={restState.totalSeconds}
          remainingSeconds={restState.remainingSeconds}
          paused={restState.paused}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onAdjust={adjustRest}
          onTogglePause={togglePauseRest}
          onSkip={() =>
            setRestState((prev) => ({
              ...prev,
              active: false,
              targetEndMs: null,
              remainingSeconds: 0,
            }))
          }
        />
      ) : null}

      <ExercisePickerDialog
        open={pickerMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPickerMode(null);
            setReplaceTargetId(null);
          }
        }}
        exercises={allExercises}
        title={
          pickerMode === "replace"
            ? "Sustituir ejercicio"
            : "Añadir ejercicio a la sesión"
        }
        confirmLabel={
          pickerMode === "replace" ? "Sustituir por este" : "Añadir a la sesión"
        }
        onSelect={handlePickExercise}
      />

      <FeelingsDialog
        open={feelingsOpen}
        onOpenChange={setFeelingsOpen}
        session={session}
        mode={feelingsMode}
        onSave={handleSaveFeelings}
      />
    </div>
  );

  function setPickerOpenReset() {
    setReplaceTargetId(null);
  }
}

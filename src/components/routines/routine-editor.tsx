"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ExerciseRow, SessionType, SetProtocol } from "@/types/database";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "@/types/workout";
import { saveTemplate } from "@/services/workouts/templates";
import {
  DAY_OF_WEEK_LABELS,
  DAY_OF_WEEK_ORDER,
  MODALITY_LABELS,
  SESSION_TYPE_LABELS,
  SET_PROTOCOL_LABELS,
  SET_PROTOCOL_SHORT_LABELS,
  SUPERSET_GROUPS,
} from "@/lib/training/constants";
import { ExercisePickerDialog } from "@/components/workout/exercise-picker-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

interface DraftTemplateExercise {
  localId: string;
  exercise: ExerciseRow;
  superset_group: string | null;
  set_protocol: SetProtocol;
  target_sets: number;
  target_reps_min: string;
  target_reps_max: string;
  target_duration_seconds: string;
  target_weight_kg: string;
  tempo: string;
  target_rir: string;
  target_rest_seconds: string;
  notes: string;
}

export function RoutineEditor({
  userId,
  allExercises,
  programs = [],
  defaultRestSeconds,
  initial,
}: {
  userId: string;
  allExercises: ExerciseRow[];
  programs?: TrainingProgramWithPhases[];
  defaultRestSeconds: number;
  initial?: WorkoutTemplateWithExercises | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEditing = Boolean(initial);

  const [name, setName] = React.useState(initial?.name ?? "");
  const [description, setDescription] = React.useState(initial?.description ?? "");
  const [sessionType, setSessionType] = React.useState<SessionType>(
    initial?.session_type ?? "strength"
  );
  const [estimatedMin, setEstimatedMin] = React.useState(
    initial?.estimated_duration_min ? String(initial.estimated_duration_min) : "60"
  );
  const [phaseId, setPhaseId] = React.useState<string>(initial?.phase_id ?? "none");
  const [dayOfWeek, setDayOfWeek] = React.useState<string>(
    initial?.day_of_week ? String(initial.day_of_week) : "none"
  );
  const [warmupNotes, setWarmupNotes] = React.useState(initial?.warmup_notes ?? "");
  const [safetyNotes, setSafetyNotes] = React.useState(initial?.safety_notes ?? "");

  const [items, setItems] = React.useState<DraftTemplateExercise[]>(() =>
    (initial?.exercises ?? []).map((item, idx) => ({
      localId: `${item.id}-${idx}`,
      exercise: item.exercise,
      superset_group: item.superset_group,
      set_protocol: (item.set_protocol ?? "standard") as SetProtocol,
      target_sets: item.target_sets,
      target_reps_min: item.target_reps_min ? String(item.target_reps_min) : "",
      target_reps_max: item.target_reps_max ? String(item.target_reps_max) : "",
      target_duration_seconds: item.target_duration_seconds
        ? String(item.target_duration_seconds)
        : "",
      target_weight_kg:
        item.target_weight_kg !== null && item.target_weight_kg !== undefined
          ? String(item.target_weight_kg)
          : "",
      tempo: item.tempo ?? "",
      target_rir: item.target_rir !== null ? String(item.target_rir) : "2",
      target_rest_seconds: String(item.target_rest_seconds || defaultRestSeconds),
      notes: item.notes ?? "",
    }))
  );
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const phaseOptions = React.useMemo(() => {
    const out: { id: string; label: string }[] = [];
    for (const program of programs) {
      for (const phase of program.phases) {
        out.push({
          id: phase.id,
          label: `${program.name} · ${phase.name}${phase.is_deload ? " (Descarga)" : ""}`,
        });
      }
    }
    return out;
  }, [programs]);

  const handleAddExercise = (exercise: ExerciseRow) => {
    const isTimeBased =
      exercise.tracking_type === "duration_only" ||
      exercise.tracking_type === "distance_duration";
    setItems((prev) => [
      ...prev,
      {
        localId: `${exercise.id}-${Date.now()}`,
        exercise,
        superset_group: null,
        set_protocol: "standard",
        target_sets: 3,
        target_reps_min: isTimeBased ? "" : "8",
        target_reps_max: isTimeBased ? "" : "12",
        target_duration_seconds: isTimeBased ? "60" : "",
        target_weight_kg: "",
        tempo: "",
        target_rir: "2",
        target_rest_seconds: String(defaultRestSeconds),
        notes: "",
      },
    ]);
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const updateItem = (localId: string, patch: Partial<DraftTemplateExercise>) => {
    setItems((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    );
  };

  const handleProtocolChange = (item: DraftTemplateExercise, next: SetProtocol) => {
    if (next === "ladder_3_7") {
      updateItem(item.localId, {
        set_protocol: next,
        target_sets: item.target_sets >= 5 ? item.target_sets : 1,
        target_reps_min: "3",
        target_reps_max: "7",
      });
      return;
    }
    updateItem(item.localId, { set_protocol: next });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ title: "Ponle un nombre a tu rutina", variant: "error" });
      return;
    }
    if (items.length === 0) {
      toast({
        title: "Agrega al menos un ejercicio",
        description: "Usa el botón para seleccionar ejercicios del catálogo.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      await saveTemplate(supabase, {
        id: initial?.id,
        user_id: userId,
        name,
        description: description || null,
        session_type: sessionType,
        estimated_duration_min: estimatedMin ? Number(estimatedMin) || null : null,
        phase_id: phaseId === "none" ? null : phaseId,
        day_of_week: dayOfWeek === "none" ? null : Number(dayOfWeek),
        warmup_notes: warmupNotes.trim() || null,
        safety_notes: safetyNotes.trim() || null,
        exercises: items.map((item) => {
          const repsMin = item.target_reps_min ? Number(item.target_reps_min) : null;
          const repsMax = item.target_reps_max ? Number(item.target_reps_max) : null;
          const normalizedMax =
            repsMin !== null && repsMax !== null && repsMax < repsMin
              ? repsMin
              : repsMax;
          const rawWeight = item.target_weight_kg.replace(",", ".").trim();
          const parsedWeight = rawWeight === "" ? null : Number(rawWeight);
          const safeWeight =
            parsedWeight !== null && Number.isFinite(parsedWeight) && parsedWeight >= 0
              ? Math.round(parsedWeight * 100) / 100
              : null;
          const rawRir = item.target_rir.replace(",", ".").trim();
          const parsedRir = rawRir === "" ? null : Number(rawRir);
          const safeRir =
            parsedRir !== null && Number.isFinite(parsedRir)
              ? Math.max(0, Math.min(5, Math.round(parsedRir * 2) / 2))
              : null;

          return {
            exercise_id: item.exercise.id,
            superset_group: item.superset_group || null,
            set_protocol: item.set_protocol,
            target_sets: Math.max(1, Number(item.target_sets) || 1),
            target_reps_min: repsMin,
            target_reps_max: normalizedMax,
            target_duration_seconds: item.target_duration_seconds
              ? Number(item.target_duration_seconds)
              : null,
            target_weight_kg: safeWeight,
            tempo: item.tempo.trim() || null,
            target_rir: safeRir,
            target_rest_seconds: Math.max(
              10,
              Math.min(600, Number(item.target_rest_seconds) || defaultRestSeconds)
            ),
            notes: item.notes || null,
          };
        }),
      });

      toast({
        title: isEditing ? "Rutina actualizada" : "Rutina creada",
        variant: "success",
      });
      router.push("/rutinas");
      router.refresh();
    } catch (err) {
      toast({
        title: "Error al guardar la rutina",
        description:
          err instanceof Error ? err.message : "Inténtalo nuevamente.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/rutinas">
            <ArrowLeft className="h-4 w-4" />
            Volver a rutinas
          </Link>
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              {isEditing ? "Editar rutina" : "Nueva rutina"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tpl-name">Nombre de la rutina *</Label>
                <Input
                  id="tpl-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Torso A — Fuerza e Hipertrofia"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Tipo de sesión</Label>
                <Select
                  value={sessionType}
                  onValueChange={(v) => setSessionType(v as SessionType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SESSION_TYPE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label>Fase del ciclo (opcional)</Label>
                <Select value={phaseId} onValueChange={setPhaseId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sin fase asignada" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin fase asignada (independiente)</SelectItem>
                    {phaseOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Día programado (opcional)</Label>
                <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sin día fijo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin día fijo</SelectItem>
                    {DAY_OF_WEEK_ORDER.map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        {DAY_OF_WEEK_LABELS[d]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tpl-desc">Descripción (opcional)</Label>
                <Textarea
                  id="tpl-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Objetivo del día o notas de progresión..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tpl-dur">Duración estimada (min)</Label>
                <Input
                  id="tpl-dur"
                  type="number"
                  min="5"
                  max="300"
                  inputMode="numeric"
                  value={estimatedMin}
                  onChange={(e) => setEstimatedMin(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tpl-warmup">Calentamiento del día (opcional)</Label>
                <Textarea
                  id="tpl-warmup"
                  value={warmupNotes}
                  onChange={(e) => setWarmupNotes(e.target.value)}
                  placeholder="Ej. 5-8 min movilidad articular + 2 series ligeras de aproximación..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tpl-safety">
                  Seguridad / Semáforo y reglas del día (opcional)
                </Label>
                <Textarea
                  id="tpl-safety"
                  value={safetyNotes}
                  onChange={(e) => setSafetyNotes(e.target.value)}
                  placeholder="Ej. Molestia 0-1 normal; 2-3 bajar carga; ≥4 detener variante y sustituir..."
                  rows={2}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-text-primary">
              Ejercicios ({items.length})
            </h2>
            <Button type="button" onClick={() => setPickerOpen(true)}>
              <Plus className="h-4 w-4" />
              Añadir ejercicio
            </Button>
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-8 text-center">
              <p className="text-sm text-text-secondary">
                Añade ejercicios para definir series, protocolo, carga objetivo, tempo,
                RIR y descansos.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item, idx) => {
                const isTime =
                  item.exercise.tracking_type === "duration_only" ||
                  item.exercise.tracking_type === "distance_duration";
                const isLadder = item.set_protocol === "ladder_3_7";
                return (
                  <Card key={item.localId} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-text-muted tabular-nums">
                            #{idx + 1}
                          </span>
                          <h3 className="font-semibold text-text-primary">
                            {item.exercise.name_es}
                          </h3>
                          {item.superset_group ? (
                            <Badge variant="accent">Superserie {item.superset_group}</Badge>
                          ) : null}
                          {item.set_protocol !== "standard" ? (
                            <Badge variant="outline">
                              {SET_PROTOCOL_SHORT_LABELS[item.set_protocol]}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {item.exercise.primary_muscle} ·{" "}
                          {MODALITY_LABELS[item.exercise.modality]}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="iconSm"
                          variant="ghost"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Subir ejercicio"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="iconSm"
                          variant="ghost"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === items.length - 1}
                          aria-label="Bajar ejercicio"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="iconSm"
                          variant="ghost"
                          onClick={() =>
                            setItems((prev) =>
                              prev.filter((row) => row.localId !== item.localId)
                            )
                          }
                          aria-label="Quitar ejercicio"
                          className="text-danger hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-6">
                      <div className="space-y-1 sm:col-span-2">
                        <Label>Protocolo</Label>
                        <Select
                          value={item.set_protocol}
                          onValueChange={(v) =>
                            handleProtocolChange(item, v as SetProtocol)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(Object.keys(SET_PROTOCOL_LABELS) as SetProtocol[]).map(
                              (key) => (
                                <SelectItem key={key} value={key}>
                                  {SET_PROTOCOL_LABELS[key]}
                                </SelectItem>
                              )
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label>{isLadder ? "Vueltas" : "Series"}</Label>
                        <Input
                          type="number"
                          min="1"
                          max="30"
                          value={item.target_sets}
                          onChange={(e) =>
                            updateItem(item.localId, {
                              target_sets: Number(e.target.value) || 1,
                            })
                          }
                          className="tabular-nums"
                        />
                      </div>

                      {isTime ? (
                        <div className="space-y-1 sm:col-span-2">
                          <Label>Duración objetivo (s)</Label>
                          <Input
                            type="number"
                            min="5"
                            value={item.target_duration_seconds}
                            onChange={(e) =>
                              updateItem(item.localId, {
                                target_duration_seconds: e.target.value,
                              })
                            }
                            className="tabular-nums"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="space-y-1">
                            <Label>Reps mín.</Label>
                            <Input
                              type="number"
                              min="1"
                              value={item.target_reps_min}
                              onChange={(e) =>
                                updateItem(item.localId, {
                                  target_reps_min: e.target.value,
                                })
                              }
                              className="tabular-nums"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Reps máx.</Label>
                            <Input
                              type="number"
                              min="1"
                              value={item.target_reps_max}
                              onChange={(e) =>
                                updateItem(item.localId, {
                                  target_reps_max: e.target.value,
                                })
                              }
                              className="tabular-nums"
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-1">
                        <Label>RIR obj.</Label>
                        <Input
                          type="number"
                          min="0"
                          max="5"
                          step="0.5"
                          inputMode="decimal"
                          value={item.target_rir}
                          onChange={(e) =>
                            updateItem(item.localId, { target_rir: e.target.value })
                          }
                          placeholder="2"
                          className="tabular-nums"
                        />
                      </div>
                    </div>

                    {isLadder ? (
                      <p className="mt-2 text-xs text-accent">
                        Al iniciar la sesión, 1 vuelta genera automáticamente 5 peldaños
                        (3-4-5-6-7 reps) con micropausa de 15 s entre peldaños.
                      </p>
                    ) : null}

                    <div className="mt-3 grid gap-3 sm:grid-cols-4">
                      <div className="space-y-1">
                        <Label>Carga / Lastre obj. (kg)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.5"
                          inputMode="decimal"
                          value={item.target_weight_kg}
                          onChange={(e) =>
                            updateItem(item.localId, {
                              target_weight_kg: e.target.value,
                            })
                          }
                          placeholder="Opcional"
                          className="tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Tempo</Label>
                        <Input
                          value={item.tempo}
                          onChange={(e) =>
                            updateItem(item.localId, { tempo: e.target.value })
                          }
                          placeholder="Ej. 3-1-1"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Descanso (s)</Label>
                        <Input
                          type="number"
                          min="10"
                          max="600"
                          value={item.target_rest_seconds}
                          onChange={(e) =>
                            updateItem(item.localId, {
                              target_rest_seconds: e.target.value,
                            })
                          }
                          className="tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Superserie</Label>
                        <Select
                          value={item.superset_group ?? "none"}
                          onValueChange={(v) =>
                            updateItem(item.localId, {
                              superset_group: v === "none" ? null : v,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Sin superserie</SelectItem>
                            {SUPERSET_GROUPS.map((g) => (
                              <SelectItem key={g} value={g}>
                                Grupo {g}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1">
                      <Label>Nota técnica del ejercicio</Label>
                      <Input
                        value={item.notes}
                        onChange={(e) =>
                          updateItem(item.localId, { notes: e.target.value })
                        }
                        placeholder="Ej. Pausa de 1 s abajo, agarre neutro, progresión doble..."
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button variant="secondary" type="button" asChild>
            <Link href="/rutinas">Cancelar</Link>
          </Button>
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : isEditing ? (
              "Guardar rutina"
            ) : (
              "Crear rutina"
            )}
          </Button>
        </div>
      </form>

      <ExercisePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        exercises={allExercises}
        onSelect={handleAddExercise}
        confirmLabel="Añadir a la rutina"
      />
    </div>
  );
}

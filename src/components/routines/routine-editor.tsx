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
import type { ExerciseRow, SessionType } from "@/types/database";
import type { WorkoutTemplateWithExercises } from "@/types/workout";
import { saveTemplate } from "@/services/workouts/templates";
import {
  MODALITY_LABELS,
  RIR_OPTIONS,
  SESSION_TYPE_LABELS,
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
  target_sets: number;
  target_reps_min: string;
  target_reps_max: string;
  target_duration_seconds: string;
  target_rir: string;
  target_rest_seconds: string;
  notes: string;
}

export function RoutineEditor({
  userId,
  allExercises,
  defaultRestSeconds,
  initial,
}: {
  userId: string;
  allExercises: ExerciseRow[];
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
  const [items, setItems] = React.useState<DraftTemplateExercise[]>(() =>
    (initial?.exercises ?? []).map((item, idx) => ({
      localId: `${item.id}-${idx}`,
      exercise: item.exercise,
      superset_group: item.superset_group,
      target_sets: item.target_sets,
      target_reps_min: item.target_reps_min ? String(item.target_reps_min) : "",
      target_reps_max: item.target_reps_max ? String(item.target_reps_max) : "",
      target_duration_seconds: item.target_duration_seconds
        ? String(item.target_duration_seconds)
        : "",
      target_rir: item.target_rir !== null ? String(item.target_rir) : "2",
      target_rest_seconds: String(item.target_rest_seconds || defaultRestSeconds),
      notes: item.notes ?? "",
    }))
  );
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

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
        target_sets: isTimeBased ? 3 : 3,
        target_reps_min: isTimeBased ? "" : "8",
        target_reps_max: isTimeBased ? "" : "12",
        target_duration_seconds: isTimeBased ? "60" : "",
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

  const updateItem = (
    localId: string,
    patch: Partial<DraftTemplateExercise>
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    );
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
        exercises: items.map((item) => {
          const repsMin = item.target_reps_min ? Number(item.target_reps_min) : null;
          const repsMax = item.target_reps_max ? Number(item.target_reps_max) : null;
          const normalizedMax =
            repsMin !== null && repsMax !== null && repsMax < repsMin
              ? repsMin
              : repsMax;
          return {
            exercise_id: item.exercise.id,
            superset_group: item.superset_group || null,
            target_sets: Math.max(1, Number(item.target_sets) || 3),
            target_reps_min: repsMin,
            target_reps_max: normalizedMax,
            target_duration_seconds: item.target_duration_seconds
              ? Number(item.target_duration_seconds)
              : null,
            target_rir: item.target_rir === "" ? null : Number(item.target_rir),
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
    } catch {
      toast({
        title: "Error al guardar la rutina",
        description: "Inténtalo nuevamente.",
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
                Añade ejercicios para definir series objetivo, rango de repeticiones, RIR
                y descansos.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item, idx) => {
                const isTime =
                  item.exercise.tracking_type === "duration_only" ||
                  item.exercise.tracking_type === "distance_duration";
                return (
                  <Card key={item.localId} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-text-muted tabular-nums">
                            #{idx + 1}
                          </span>
                          <h3 className="font-semibold text-text-primary">
                            {item.exercise.name_es}
                          </h3>
                          {item.superset_group ? (
                            <Badge variant="accent">Superserie {item.superset_group}</Badge>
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

                    <div className="mt-4 grid gap-3 sm:grid-cols-5">
                      <div className="space-y-1">
                        <Label>Series</Label>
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
                        <Label>RIR objetivo</Label>
                        <Select
                          value={item.target_rir}
                          onValueChange={(v) =>
                            updateItem(item.localId, { target_rir: v })
                          }
                        >
                          <SelectTrigger className="tabular-nums">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {RIR_OPTIONS.map((rir) => (
                              <SelectItem key={rir} value={String(rir)}>
                                RIR {rir >= 4 ? "4+" : rir}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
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
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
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
                      <div className="space-y-1 sm:col-span-2">
                        <Label>Nota del ejercicio</Label>
                        <Input
                          value={item.notes}
                          onChange={(e) =>
                            updateItem(item.localId, { notes: e.target.value })
                          }
                          placeholder="Ej. Pausa de 1 s abajo, agarre neutro..."
                        />
                      </div>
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

"use client";

import * as React from "react";
import { Check, Search } from "lucide-react";
import type { ExerciseRow } from "@/types/database";
import type { ExerciseMediaAsset } from "@/types/workout";
import { filterExercisesBilingual } from "@/services/workouts/exercises";
import { MODALITY_LABELS, MUSCLE_GROUPS } from "@/lib/training/constants";
import { ExerciseMediaPlayer } from "@/components/exercises/exercise-media-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface ExercisePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercises: ExerciseRow[];
  title?: string;
  description?: string;
  confirmLabel?: string;
  onSelect: (exercise: ExerciseRow) => void;
}

function PickerBody({
  exercises,
  confirmLabel,
  onSelect,
  onClose,
}: {
  exercises: ExerciseRow[];
  confirmLabel: string;
  onSelect: (exercise: ExerciseRow) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = React.useState("");
  const [muscle, setMuscle] = React.useState("all");
  const [selectedId, setSelectedId] = React.useState<string>(exercises[0]?.id ?? "");
  const [mediaMap, setMediaMap] = React.useState<Record<string, ExerciseMediaAsset>>({});

  const filtered = React.useMemo(
    () =>
      filterExercisesBilingual(exercises, {
        query,
        muscle,
      }),
    [exercises, query, muscle]
  );

  const previewExercise =
    filtered.find((ex) => ex.id === selectedId) ?? filtered[0] ?? null;

  React.useEffect(() => {
    if (!previewExercise || mediaMap[previewExercise.id]) return;
    let cancelled = false;
    const targetId = previewExercise.id;
    fetch(`/api/exercises/${encodeURIComponent(targetId)}/media`)
      .then((res) => (res.ok ? (res.json() as Promise<ExerciseMediaAsset>) : null))
      .then((data) => {
        if (!cancelled && data) {
          setMediaMap((prev) => ({ ...prev, [targetId]: data }));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [previewExercise, mediaMap]);

  const handleConfirm = (ex: ExerciseRow) => {
    onSelect(ex);
    onClose();
  };

  return (
    <div className="grid gap-4 md:grid-cols-12">
      <div className="space-y-3 md:col-span-7">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ejercicio (ej. dominadas, row, press)..."
            className="pl-10"
            autoFocus
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setMuscle("all")}
            className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
              muscle === "all"
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface-elevated text-text-secondary"
            }`}
          >
            Todos
          </button>
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMuscle(m)}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                muscle === m
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-elevated text-text-secondary"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-text-muted">
              Sin coincidencias para tu búsqueda.
            </p>
          ) : (
            filtered.map((ex) => {
              const selected = previewExercise?.id === ex.id;
              return (
                <div
                  key={ex.id}
                  onClick={() => setSelectedId(ex.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                    selected
                      ? "border-accent bg-accent-soft/60"
                      : "border-border bg-surface-elevated hover:border-border-strong"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {ex.name_es}
                    </p>
                    <p className="truncate text-xs text-text-secondary">
                      {ex.primary_muscle} · {MODALITY_LABELS[ex.modality]} ·{" "}
                      {ex.canonical_name_en}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={selected ? "default" : "secondary"}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleConfirm(ex);
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Elegir
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Vista previa 3D MoveKit */}
      <div className="hidden md:flex md:col-span-5 md:flex-col md:justify-between gap-3 rounded-2xl border border-border bg-surface-elevated p-4">
        {previewExercise ? (
          <>
            <div className="space-y-3">
              <ExerciseMediaPlayer
                exerciseId={previewExercise.id}
                exerciseName={previewExercise.name_es}
                primaryMuscle={previewExercise.primary_muscle}
                secondaryMuscles={previewExercise.secondary_muscles ?? []}
                executionCues={previewExercise.execution_cues ?? []}
                anatomyReferenceUrl={previewExercise.anatomy_reference_url}
                media={mediaMap[previewExercise.id]}
                compact
                priority
              />
              <div>
                <h4 className="text-base font-semibold text-text-primary">
                  {previewExercise.name_es}
                </h4>
                <p className="text-xs text-text-muted">
                  {previewExercise.canonical_name_en}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant="accent">{previewExercise.primary_muscle}</Badge>
                  <Badge>{MODALITY_LABELS[previewExercise.modality]}</Badge>
                </div>
              </div>
              {previewExercise.execution_cues?.length > 0 ? (
                <ul className="space-y-1 text-xs text-text-secondary">
                  {previewExercise.execution_cues.slice(0, 3).map((cue, i) => (
                    <li key={i} className="leading-relaxed">
                      • {cue}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <Button className="w-full" onClick={() => handleConfirm(previewExercise)}>
              {confirmLabel}
            </Button>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-text-muted">
            Selecciona un ejercicio para ver su animación 3D.
          </div>
        )}
      </div>
    </div>
  );
}

export function ExercisePickerDialog({
  open,
  onOpenChange,
  exercises,
  title = "Seleccionar ejercicio",
  description = "Busca en español o inglés y previsualiza la técnica 3D antes de añadirlo.",
  confirmLabel = "Usar este ejercicio",
  onSelect,
}: ExercisePickerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {open ? (
          <PickerBody
            exercises={exercises}
            confirmLabel={confirmLabel}
            onSelect={onSelect}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

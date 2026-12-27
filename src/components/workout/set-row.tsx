"use client";

import * as React from "react";
import { Check, Minus, Plus, Trash2 } from "lucide-react";
import type {
  ExerciseTrackingType,
  UnitPreference,
  WorkoutSetRow,
  WorkoutSetType,
} from "@/types/database";
import type { PreviousSetSnapshot } from "@/types/workout";
import {
  formatPreviousSetSummary,
  formatRirLabel,
  formatWeight,
  formatWeightNumber,
  getEffectiveLoadKg,
  getSetVolumeKg,
  kgToUnit,
  rirToRpe,
  roundWeight,
  unitToKg,
} from "@/lib/training/metrics";
import {
  RIR_OPTIONS,
  SET_TYPE_LABELS,
  SET_TYPE_SHORT,
  getRirBadgeStyle,
} from "@/lib/training/constants";
import { cn, formatNumberEs } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SetRowProps {
  set: WorkoutSetRow;
  trackingType: ExerciseTrackingType;
  unit: UnitPreference;
  bodyweightKg: number | null;
  previousSet?: PreviousSetSnapshot;
  isFocused?: boolean;
  onFocus?: () => void;
  onChange: (patch: Partial<WorkoutSetRow>) => void;
  onToggleComplete: () => void;
  onDelete: () => void;
}

export function SetRow({
  set,
  trackingType,
  unit,
  bodyweightKg,
  previousSet,
  isFocused = false,
  onFocus,
  onChange,
  onToggleComplete,
  onDelete,
}: SetRowProps) {
  const prevText = formatPreviousSetSummary(
    previousSet,
    trackingType,
    unit,
    bodyweightKg
  );

  const isWeightReps = trackingType === "weight_reps";
  const isWeightedBw = trackingType === "weighted_bodyweight_reps";
  const isAssistedBw = trackingType === "assisted_bodyweight_reps";
  const isDurationOnly = trackingType === "duration_only";
  const isDistanceDuration = trackingType === "distance_duration";

  const weightFieldKg = isWeightReps
    ? set.weight_kg
    : isWeightedBw
      ? set.added_weight_kg
      : isAssistedBw
        ? set.assisted_weight_kg
        : null;

  const [stepOption, setStepOption] = React.useState<number>(() => (unit === "lb" ? 5 : 2.5));
  const stepOptions = unit === "lb" ? [5, 2.5, 1] : [2.5, 1, 0.5];
  const activeStep = stepOptions.includes(stepOption) ? stepOption : stepOptions[0];

  const handleWeightInput = (raw: string) => {
    const cleaned = raw.replace(",", ".").trim();
    const numeric = cleaned === "" ? null : Number(cleaned);
    const kgVal =
      numeric !== null && !Number.isNaN(numeric)
        ? Math.max(0, Math.round(unitToKg(numeric, unit) * 100) / 100)
        : null;

    if (isWeightReps) onChange({ weight_kg: kgVal });
    else if (isWeightedBw) onChange({ added_weight_kg: kgVal });
    else if (isAssistedBw) onChange({ assisted_weight_kg: kgVal });
  };

  const adjustWeight = (direction: -1 | 1) => {
    const currentDisplay = kgToUnit(weightFieldKg ?? 0, unit);
    const nextDisplay = Math.max(
      0,
      roundWeight(currentDisplay + direction * activeStep, 0.5)
    );
    const nextKg = Math.round(unitToKg(nextDisplay, unit) * 100) / 100;

    if (isWeightReps) onChange({ weight_kg: nextKg });
    else if (isWeightedBw) onChange({ added_weight_kg: nextKg });
    else if (isAssistedBw) onChange({ assisted_weight_kg: nextKg });
  };

  const adjustReps = (delta: number) => {
    const next = Math.max(0, (set.reps ?? 0) + delta);
    onChange({ reps: next });
  };

  const adjustDuration = (delta: number) => {
    const next = Math.max(0, (set.duration_seconds ?? 0) + delta);
    onChange({ duration_seconds: next });
  };

  const volumeKg = getSetVolumeKg(trackingType, set, bodyweightKg);
  const effectiveLoadKg = getEffectiveLoadKg(trackingType, set, bodyweightKg);

  return (
    <div
      onClick={onFocus}
      className={cn(
        "rounded-2xl border p-3 transition-colors space-y-2.5",
        set.is_completed
          ? "border-accent/40 bg-accent-soft/20"
          : isFocused
            ? "border-border-strong bg-surface-elevated"
            : "border-border bg-surface-elevated/50"
      )}
    >
      {/* Cabecera: número, tipo de serie y marca anterior */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl border px-2 text-xs font-bold tabular-nums cursor-pointer",
                  set.set_type === "warmup" &&
                    "border-info/40 bg-info-soft text-info",
                  set.set_type === "working" &&
                    "border-border-strong bg-surface text-text-primary",
                  set.set_type === "dropset" &&
                    "border-warning/40 bg-warning-soft text-warning",
                  set.set_type === "failure" &&
                    "border-danger/40 bg-danger-soft text-danger"
                )}
                aria-label="Cambiar tipo de serie"
              >
                {set.set_type === "working"
                  ? set.set_number
                  : `${SET_TYPE_SHORT[set.set_type]}${set.set_number}`}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {(Object.keys(SET_TYPE_LABELS) as WorkoutSetType[]).map((type) => (
                <DropdownMenuItem
                  key={type}
                  onClick={() => onChange({ set_type: type })}
                >
                  <span className="w-5 font-bold text-text-muted">
                    {SET_TYPE_SHORT[type]}
                  </span>
                  {SET_TYPE_LABELS[type]}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem
                onClick={onDelete}
                className="text-danger focus:bg-danger-soft focus:text-danger"
              >
                <Trash2 className="h-4 w-4" />
                Eliminar serie
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="min-w-0">
            <p className="truncate text-xs text-text-secondary tabular-nums">
              <span className="text-text-muted">Anterior: </span>
              {prevText}
            </p>
            {(isWeightedBw || isAssistedBw) && bodyweightKg ? (
              <p className="text-[11px] text-accent tabular-nums">
                Carga total: {formatWeight(effectiveLoadKg, unit)} (PC{" "}
                {formatWeight(bodyweightKg, unit)})
              </p>
            ) : null}
          </div>
        </div>

        {/* Botón Check de serie en 1 toque */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete();
          }}
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer",
            set.is_completed
              ? "border-accent bg-accent text-accent-fg"
              : "border-border-strong bg-surface text-text-secondary hover:border-accent hover:text-accent"
          )}
          aria-label={
            set.is_completed
              ? `Marcar serie ${set.set_number} como pendiente`
              : `Completar serie ${set.set_number}`
          }
        >
          <Check className="h-5 w-5 stroke-[2.6]" />
        </button>
      </div>

      {/* Inputs táctiles grandes */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {(isWeightReps || isWeightedBw || isAssistedBw) && (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-text-muted">
              <div className="flex items-center gap-1.5">
                <span>
                  {isWeightedBw
                    ? `Lastre (${unit})`
                    : isAssistedBw
                      ? `Asistencia (${unit})`
                      : `Peso (${unit})`}
                </span>
                <div className="flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5">
                  {stepOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setStepOption(opt);
                      }}
                      className={cn(
                        "rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums cursor-pointer",
                        activeStep === opt
                          ? "bg-accent-soft text-accent"
                          : "text-text-muted hover:text-text-primary"
                      )}
                      aria-label={`Incremento de ${opt} ${unit}`}
                    >
                      ±{opt}
                    </button>
                  ))}
                </div>
              </div>
              {volumeKg > 0 ? (
                <span className="tabular-nums">
                  Vol: {formatNumberEs(Math.round(kgToUnit(volumeKg, unit)))} {unit}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustWeight(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface text-text-primary hover:bg-surface-hover cursor-pointer"
                aria-label={`Restar ${activeStep} ${unit}`}
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                step="0.5"
                min="0"
                inputMode="decimal"
                value={formatWeightNumber(weightFieldKg, unit)}
                onChange={(e) => handleWeightInput(e.target.value)}
                placeholder="0"
                aria-label="Peso de la serie"
                className="h-11 min-w-0 flex-1 rounded-xl border border-border-strong bg-surface px-2 text-center text-base font-bold text-text-primary tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
              <button
                type="button"
                onClick={() => adjustWeight(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface text-text-primary hover:bg-surface-hover cursor-pointer"
                aria-label={`Sumar ${activeStep} ${unit}`}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {isDistanceDuration && (
          <div className="space-y-1">
            <span className="block text-[11px] text-text-muted">Distancia (km)</span>
            <input
              type="number"
              step="0.1"
              min="0"
              inputMode="decimal"
              value={set.distance_km ?? ""}
              onChange={(e) => {
                const val = e.target.value.trim();
                onChange({
                  distance_km: val === "" ? null : Math.max(0, Number(val) || 0),
                });
              }}
              placeholder="0.0"
              aria-label="Distancia en kilómetros"
              className="h-11 w-full rounded-xl border border-border-strong bg-surface px-3 text-center text-base font-bold text-text-primary tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
        )}

        {isDurationOnly || isDistanceDuration ? (
          <div className="space-y-1">
            <span className="block text-[11px] text-text-muted">
              Duración (segundos)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustDuration(-15)}
                className="flex h-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface px-3 text-xs font-bold text-text-primary tabular-nums hover:bg-surface-hover cursor-pointer"
              >
                -15s
              </button>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={set.duration_seconds ?? ""}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChange({
                    duration_seconds:
                      val === "" ? null : Math.max(0, Math.round(Number(val) || 0)),
                  });
                }}
                placeholder="60"
                aria-label="Duración en segundos"
                className="h-11 min-w-0 flex-1 rounded-xl border border-border-strong bg-surface px-2 text-center text-base font-bold text-text-primary tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
              <button
                type="button"
                onClick={() => adjustDuration(15)}
                className="flex h-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface px-3 text-xs font-bold text-text-primary tabular-nums hover:bg-surface-hover cursor-pointer"
              >
                +15s
              </button>
            </div>
          </div>
        ) : (
          <div className={cn("space-y-1", trackingType === "bodyweight_reps" && "sm:col-span-2")}>
            <div className="flex items-center justify-between text-[11px] text-text-muted">
              <span>Repeticiones</span>
              {trackingType === "bodyweight_reps" && bodyweightKg ? (
                <span className="tabular-nums">
                  PC: {formatWeight(bodyweightKg, unit)} · Vol:{" "}
                  {formatNumberEs(Math.round(kgToUnit(volumeKg, unit)))} {unit}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustReps(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface text-text-primary hover:bg-surface-hover cursor-pointer"
                aria-label="Restar 1 repetición"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={set.reps ?? ""}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChange({
                    reps: val === "" ? null : Math.max(0, Math.round(Number(val) || 0)),
                  });
                }}
                placeholder="0"
                aria-label="Repeticiones de la serie"
                className="h-11 min-w-0 flex-1 rounded-xl border border-border-strong bg-surface px-2 text-center text-base font-bold text-text-primary tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
              <button
                type="button"
                onClick={() => adjustReps(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-surface text-text-primary hover:bg-surface-hover cursor-pointer"
                aria-label="Sumar 1 repetición"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Selector táctil de RIR (0 a 4+) con RPE calculado */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[11px] font-medium text-text-muted">RIR</span>
          {RIR_OPTIONS.map((opt) => {
            const active = set.rir === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() =>
                  onChange({
                    rir: opt,
                    rpe: rirToRpe(opt),
                  })
                }
                className={cn(
                  "min-h-8 min-w-[34px] rounded-lg border px-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                  active
                    ? getRirBadgeStyle(opt)
                    : "border-border bg-surface text-text-muted hover:text-text-primary"
                )}
              >
                {formatRirLabel(opt)}
              </button>
            );
          })}
        </div>

        {set.rir !== null ? (
          <span className="text-[11px] text-text-muted tabular-nums">
            RPE {formatNumberEs(set.rpe ?? rirToRpe(set.rir) ?? 8, 1)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

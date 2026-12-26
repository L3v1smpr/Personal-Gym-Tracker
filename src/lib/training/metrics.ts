import type {
  ExerciseTrackingType,
  UnitPreference,
  WorkoutSetRow,
} from "@/types/database";
import type { PreviousSetSnapshot } from "@/types/workout";
import { formatDurationSeconds, formatNumberEs } from "@/lib/utils";

const KG_TO_LB = 2.2046226218;

export function kgToUnit(kg: number, unit: UnitPreference): number {
  return unit === "lb" ? kg * KG_TO_LB : kg;
}

export function unitToKg(value: number, unit: UnitPreference): number {
  return unit === "lb" ? value / KG_TO_LB : value;
}

export function roundWeight(value: number, step = 0.5): number {
  return Math.round(value / step) * step;
}

export function formatWeight(
  kg: number | null | undefined,
  unit: UnitPreference,
  decimals = 1
): string {
  if (kg === null || kg === undefined || Number.isNaN(kg)) return "—";
  const converted = kgToUnit(kg, unit);
  const isWhole = Math.abs(converted - Math.round(converted)) < 0.05;
  return `${formatNumberEs(converted, isWhole ? 0 : decimals)} ${unit}`;
}

export function formatWeightNumber(kg: number | null | undefined, unit: UnitPreference): string {
  if (kg === null || kg === undefined || Number.isNaN(kg)) return "";
  const converted = kgToUnit(kg, unit);
  const rounded = Math.round(converted * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Calcula la carga efectiva (kg) de una serie según su tracking_type.
 * En calistenia lastrada suma peso corporal + lastre; en asistida resta la asistencia.
 */
export function getEffectiveLoadKg(
  trackingType: ExerciseTrackingType,
  set: Pick<
    WorkoutSetRow,
    "weight_kg" | "added_weight_kg" | "assisted_weight_kg"
  >,
  bodyweightKg: number | null | undefined
): number {
  const bw = bodyweightKg && bodyweightKg > 0 ? bodyweightKg : 0;
  switch (trackingType) {
    case "weight_reps":
      return Math.max(0, set.weight_kg ?? 0);
    case "bodyweight_reps":
      return bw;
    case "weighted_bodyweight_reps":
      return bw + Math.max(0, set.added_weight_kg ?? 0);
    case "assisted_bodyweight_reps":
      return Math.max(0, bw - Math.max(0, set.assisted_weight_kg ?? 0));
    case "duration_only":
    case "distance_duration":
      return 0;
  }
}

export function getSetVolumeKg(
  trackingType: ExerciseTrackingType,
  set: Pick<
    WorkoutSetRow,
    "weight_kg" | "added_weight_kg" | "assisted_weight_kg" | "reps"
  >,
  bodyweightKg: number | null | undefined
): number {
  if (trackingType === "duration_only" || trackingType === "distance_duration") {
    return 0;
  }
  const reps = Math.max(0, set.reps ?? 0);
  if (reps === 0) return 0;
  const load = getEffectiveLoadKg(trackingType, set, bodyweightKg);
  return Math.round(load * reps * 10) / 10;
}

/**
 * Fórmula de Epley para estimación de 1RM (válida entre 1 y 15 repeticiones).
 * Para 1 rep devuelve directamente el peso levantado.
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const cappedReps = Math.min(reps, 15);
  return Math.round(weightKg * (1 + cappedReps / 30) * 10) / 10;
}

export function rirToRpe(rir: number | null | undefined): number | null {
  if (rir === null || rir === undefined || Number.isNaN(rir)) return null;
  const clamped = Math.max(0, Math.min(5, rir));
  return Math.round((10 - clamped) * 2) / 2;
}

export function rpeToRir(rpe: number | null | undefined): number | null {
  if (rpe === null || rpe === undefined || Number.isNaN(rpe)) return null;
  const clamped = Math.max(5, Math.min(10, rpe));
  return Math.round((10 - clamped) * 2) / 2;
}

export function formatRirLabel(rir: number | null | undefined): string {
  if (rir === null || rir === undefined) return "—";
  if (rir >= 4) return "4+";
  return Number.isInteger(rir) ? String(rir) : rir.toFixed(1);
}

export function formatPreviousSetSummary(
  prev: PreviousSetSnapshot | undefined,
  trackingType: ExerciseTrackingType,
  unit: UnitPreference,
  fallbackBodyweightKg?: number | null
): string {
  if (!prev) return "Sin registro previo";
  const rirPart = prev.rir !== null ? ` @ RIR ${formatRirLabel(prev.rir)}` : "";

  switch (trackingType) {
    case "weight_reps":
      if (prev.weightKg === null && prev.reps === null) return "Sin registro previo";
      return `${formatWeight(prev.weightKg ?? 0, unit)} × ${prev.reps ?? 0}${rirPart}`;
    case "bodyweight_reps":
      return `PC × ${prev.reps ?? 0}${rirPart}`;
    case "weighted_bodyweight_reps": {
      const bw = prev.bodyweightKgSnapshot ?? fallbackBodyweightKg ?? null;
      const added = prev.addedWeightKg ?? 0;
      const totalLabel = bw ? ` (${formatWeight(bw + added, unit)} total)` : "";
      return `+${formatWeight(added, unit)} × ${prev.reps ?? 0}${totalLabel}${rirPart}`;
    }
    case "assisted_bodyweight_reps": {
      const assist = prev.assistedWeightKg ?? 0;
      return `-${formatWeight(assist, unit)} asist. × ${prev.reps ?? 0}${rirPart}`;
    }
    case "duration_only":
      return `${formatDurationSeconds(prev.durationSeconds ?? 0)}${rirPart}`;
    case "distance_duration": {
      const dist = prev.distanceKm ?? 0;
      const distLabel = `${formatNumberEs(dist, dist % 1 === 0 ? 0 : 2)} km`;
      return `${distLabel} · ${formatDurationSeconds(prev.durationSeconds ?? 0)}`;
    }
  }
}

export function getIsoWeekKey(isoDate: string): string {
  const date = new Date(isoDate);
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-S${String(weekNo).padStart(2, "0")}`;
}

export function getIsoWeekStartMs(date: Date): number {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() - (day - 1));
  return copy.getTime();
}

/**
 * Calcula la racha semanal consecutiva de entrenamientos completados.
 * Permite que la semana actual aún no tenga sesión si la anterior sí la tuvo.
 */
export function calculateWeeklyStreak(completedDatesIso: string[], now = new Date()): number {
  if (completedDatesIso.length === 0) return 0;
  const weekMs = 7 * 86400000;
  const trainedWeeks = new Set<number>();
  for (const iso of completedDatesIso) {
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) {
      trainedWeeks.add(getIsoWeekStartMs(parsed));
    }
  }
  const currentWeek = getIsoWeekStartMs(now);
  let cursor = trainedWeeks.has(currentWeek)
    ? currentWeek
    : trainedWeeks.has(currentWeek - weekMs)
      ? currentWeek - weekMs
      : null;

  if (cursor === null) return 0;
  let streak = 0;
  while (trainedWeeks.has(cursor)) {
    streak += 1;
    cursor -= weekMs;
  }
  return streak;
}

export function formatSetLineSpanish(
  trackingType: ExerciseTrackingType,
  set: Pick<
    WorkoutSetRow,
    "weight_kg" | "added_weight_kg" | "assisted_weight_kg" | "reps" | "duration_seconds" | "distance_km"
  >,
  unit: UnitPreference,
  bodyweightKg?: number | null
): { load: string; work: string } {
  switch (trackingType) {
    case "weight_reps":
      return {
        load: formatWeight(set.weight_kg ?? 0, unit),
        work: `${set.reps ?? 0} reps`,
      };
    case "bodyweight_reps":
      return {
        load: bodyweightKg ? `PC (${formatWeight(bodyweightKg, unit)})` : "PC",
        work: `${set.reps ?? 0} reps`,
      };
    case "weighted_bodyweight_reps": {
      const added = set.added_weight_kg ?? 0;
      const total = bodyweightKg ? ` (${formatWeight(bodyweightKg + added, unit)})` : "";
      return {
        load: `PC + ${formatWeight(added, unit)}${total}`,
        work: `${set.reps ?? 0} reps`,
      };
    }
    case "assisted_bodyweight_reps":
      return {
        load: `-${formatWeight(set.assisted_weight_kg ?? 0, unit)} asist.`,
        work: `${set.reps ?? 0} reps`,
      };
    case "duration_only":
      return {
        load: "Tiempo",
        work: formatDurationSeconds(set.duration_seconds ?? 0),
      };
    case "distance_duration": {
      const d = set.distance_km ?? 0;
      return {
        load: `${formatNumberEs(d, d % 1 === 0 ? 0 : 2)} km`,
        work: formatDurationSeconds(set.duration_seconds ?? 0),
      };
    }
  }
}

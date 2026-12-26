import type {
  ExerciseModality,
  ExerciseRow,
  OverallFeeling,
  UnitPreference,
  WorkoutSessionRow,
  WorkoutSetRow,
} from "@/types/database";
import type {
  ReportExerciseBlock,
  ReportFilterOptions,
  ReportMilestoneRow,
  ReportSessionEntry,
  WorkoutReportData,
} from "@/lib/pdf/types";
import {
  MODALITY_LABELS,
  SESSION_TYPE_LABELS,
  SET_TYPE_LABELS,
  getFeelingLabel,
} from "@/lib/training/constants";
import {
  calculateEpley1RM,
  formatRirLabel,
  formatSetLineSpanish,
  formatWeight,
  getEffectiveLoadKg,
  getSetVolumeKg,
} from "@/lib/training/metrics";
import { formatDateTimeEs, formatShortDateEs } from "@/lib/utils";

export interface ReportSourceSession {
  session: WorkoutSessionRow;
  items: {
    exercise: ExerciseRow;
    notes: string | null;
    sets: WorkoutSetRow[];
  }[];
}

function avg(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

export function buildWorkoutReportData(params: {
  athleteName: string;
  unit: UnitPreference;
  fallbackBodyweightKg: number | null;
  filters: ReportFilterOptions;
  sessionsInRange: ReportSourceSession[];
  priorExerciseBest1Rm?: Record<string, { maxWeightKg: number; estimated1RmKg: number }>;
  issuedAt?: Date;
}): WorkoutReportData {
  const {
    athleteName,
    unit,
    fallbackBodyweightKg,
    filters,
    sessionsInRange,
    priorExerciseBest1Rm = {},
    issuedAt = new Date(),
  } = params;

  const sorted = [...sessionsInRange].sort((a, b) =>
    a.session.started_at < b.session.started_at ? -1 : 1
  );

  let totalMinutes = 0;
  let totalVolumeKg = 0;
  let effectiveSets = 0;
  const rirs: number[] = [];
  const energies: number[] = [];
  const fatigues: number[] = [];
  const sleeps: number[] = [];
  const feelingCounts = new Map<OverallFeeling, number>();
  const modalitySets = new Map<ExerciseModality, number>();
  let totalModalitySets = 0;

  const rangeBest = new Map<
    string,
    {
      exerciseName: string;
      primaryMuscle: string;
      maxWeightKg: number;
      estimated1RmKg: number;
      bestReps: number;
      trackingType: ExerciseRow["tracking_type"];
    }
  >();

  const sessionEntries: ReportSessionEntry[] = [];

  for (const entry of sorted) {
    const s = entry.session;
    const bw = s.bodyweight_kg_snapshot ?? fallbackBodyweightKg;
    const startMs = new Date(s.started_at).getTime();
    const endMs = s.ended_at ? new Date(s.ended_at).getTime() : startMs + 45 * 60000;
    const durationMinutes = Math.max(5, Math.min(300, Math.round((endMs - startMs) / 60000)));
    totalMinutes += durationMinutes;

    if (s.pre_energy_level) energies.push(s.pre_energy_level);
    if (s.perceived_fatigue) fatigues.push(s.perceived_fatigue);
    if (s.sleep_quality) sleeps.push(s.sleep_quality);
    if (s.overall_feeling) {
      feelingCounts.set(
        s.overall_feeling,
        (feelingCounts.get(s.overall_feeling) ?? 0) + 1
      );
    }

    let sessionVolumeKg = 0;
    let sessionEffectiveSets = 0;
    const exerciseBlocks: ReportExerciseBlock[] = [];

    for (const item of entry.items) {
      const ex = item.exercise;
      if (filters.modality !== "all" && ex.modality !== filters.modality) {
        continue;
      }

      const visibleSets = item.sets.filter((set) => {
        if (!set.is_completed) return false;
        if (!filters.includeWarmups && set.set_type === "warmup") return false;
        return true;
      });

      if (visibleSets.length === 0) continue;

      const setLines = visibleSets.map((set) => {
        const isWorking = set.set_type !== "warmup";
        if (isWorking) {
          effectiveSets += 1;
          sessionEffectiveSets += 1;
          totalModalitySets += 1;
          modalitySets.set(ex.modality, (modalitySets.get(ex.modality) ?? 0) + 1);

          const vol = getSetVolumeKg(ex.tracking_type, set, bw);
          const load = getEffectiveLoadKg(ex.tracking_type, set, bw);
          const reps = set.reps ?? 0;
          const e1rm = calculateEpley1RM(load, reps);

          totalVolumeKg += vol;
          sessionVolumeKg += vol;
          if (set.rir !== null) rirs.push(set.rir);

          const prev = rangeBest.get(ex.id);
          if (!prev) {
            rangeBest.set(ex.id, {
              exerciseName: ex.name_es,
              primaryMuscle: ex.primary_muscle,
              maxWeightKg: load,
              estimated1RmKg: e1rm,
              bestReps: reps,
              trackingType: ex.tracking_type,
            });
          } else {
            prev.maxWeightKg = Math.max(prev.maxWeightKg, load);
            prev.estimated1RmKg = Math.max(prev.estimated1RmKg, e1rm);
            prev.bestReps = Math.max(prev.bestReps, reps);
          }
        }

        const formatted = formatSetLineSpanish(ex.tracking_type, set, unit, bw);
        return {
          setNumber: set.set_number,
          setTypeLabel: SET_TYPE_LABELS[set.set_type],
          loadLabel: formatted.load,
          workLabel: formatted.work,
          rirLabel: formatRirLabel(set.rir),
        };
      });

      exerciseBlocks.push({
        exerciseName: ex.name_es,
        modalityLabel: MODALITY_LABELS[ex.modality],
        primaryMuscle: ex.primary_muscle,
        notes: filters.includeNotes ? item.notes : null,
        sets: setLines,
      });
    }

    if (filters.modality !== "all" && exerciseBlocks.length === 0) {
      continue;
    }

    sessionEntries.push({
      id: s.id,
      dateLabel: formatShortDateEs(s.started_at),
      title: s.title,
      sessionType: s.session_type,
      sessionTypeLabel: SESSION_TYPE_LABELS[s.session_type],
      durationMinutes,
      feeling: s.overall_feeling,
      feelingLabel: getFeelingLabel(s.overall_feeling),
      preEnergy: s.pre_energy_level,
      perceivedFatigue: s.perceived_fatigue,
      sleepQuality: s.sleep_quality,
      notes: filters.includeNotes ? s.notes : null,
      totalVolumeKg: Math.round(sessionVolumeKg),
      effectiveSets: sessionEffectiveSets,
      exercises: exerciseBlocks,
    });
  }

  let topFeeling: OverallFeeling | null = null;
  let topCount = 0;
  for (const [f, count] of feelingCounts.entries()) {
    if (count > topCount) {
      topFeeling = f;
      topCount = count;
    }
  }

  const modalityDistribution = Array.from(modalitySets.entries())
    .map(([modality, sets]) => ({
      modality,
      label: MODALITY_LABELS[modality],
      sets,
      percentage:
        totalModalitySets > 0 ? Math.round((sets / totalModalitySets) * 100) : 0,
    }))
    .sort((a, b) => b.sets - a.sets);

  const milestones: ReportMilestoneRow[] = Array.from(rangeBest.entries())
    .map(([exId, current]) => {
      const prior = priorExerciseBest1Rm[exId];
      const hasPrior = Boolean(prior && prior.estimated1RmKg > 0);
      const isPr =
        current.estimated1RmKg > 0 &&
        (!hasPrior || current.estimated1RmKg > (prior?.estimated1RmKg ?? 0));

      return {
        exerciseName: current.exerciseName,
        primaryMuscle: current.primaryMuscle,
        previousBestLabel: hasPrior
          ? formatWeight(prior!.estimated1RmKg, unit)
          : "Primera marca",
        newBestLabel:
          current.estimated1RmKg > 0
            ? `${formatWeight(current.estimated1RmKg, unit)} (máx ${formatWeight(current.maxWeightKg, unit)})`
            : `${current.bestReps} reps`,
        estimated1RmKg: current.estimated1RmKg,
        maxWeightKg: current.maxWeightKg,
        isPr,
      };
    })
    .sort((a, b) => Number(b.isPr) - Number(a.isPr) || b.estimated1RmKg - a.estimated1RmKg)
    .slice(0, 18);

  const filterParts = [
    filters.modality === "all"
      ? "Todas las modalidades"
      : `Modalidad: ${MODALITY_LABELS[filters.modality]}`,
    filters.includeWarmups ? "Incluye calentamiento" : "Solo series efectivas",
    filters.includeNotes ? "Incluye notas y sensaciones" : "Sin notas libres",
  ];

  return {
    athleteName: athleteName || "Atleta",
    unit,
    startDate: filters.startDate,
    endDate: filters.endDate,
    issuedAtLabel: formatDateTimeEs(issuedAt.toISOString()),
    filtersSummary: filterParts.join(" · "),
    summary: {
      totalSessions: sessionEntries.length,
      totalMinutes,
      totalVolumeKg: Math.round(totalVolumeKg),
      effectiveSets,
      avgRir: avg(rirs),
      avgEnergy: avg(energies),
      avgFatigue: avg(fatigues),
      avgSleep: avg(sleeps),
      topFeelingLabel: getFeelingLabel(topFeeling),
      modalityDistribution,
    },
    milestones,
    sessions: sessionEntries,
  };
}

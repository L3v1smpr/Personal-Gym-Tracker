import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  ExerciseRow,
  UnitPreference,
  WorkoutSessionRow,
  WorkoutSetRow,
} from "@/types/database";
import type {
  AnalyticsDashboardData,
  ExerciseProgressionSeriesPoint,
  MuscleVolumePoint,
  PersonalRecordRow,
  RirFatiguePoint,
  SessionSummaryItem,
} from "@/types/workout";
import {
  calculateEpley1RM,
  calculateWeeklyStreak,
  getEffectiveLoadKg,
  getIsoWeekKey,
  getSetVolumeKg,
} from "@/lib/training/metrics";
import { formatDayMonthEs } from "@/lib/utils";

export type AnalyticsRangeKey = "7d" | "30d" | "90d" | "all";

interface EnrichedSessionData {
  session: WorkoutSessionRow;
  items: {
    exercise: ExerciseRow;
    sets: WorkoutSetRow[];
  }[];
}

export function computeAnalyticsFromSessions(
  sessions: EnrichedSessionData[],
  unit: UnitPreference,
  fallbackBodyweightKg: number | null,
  range: AnalyticsRangeKey,
  now = new Date()
): AnalyticsDashboardData {
  const completedAll = sessions
    .filter((item) => item.session.status === "completed")
    .sort((a, b) => (a.session.started_at < b.session.started_at ? -1 : 1));

  const cutoffMs =
    range === "7d"
      ? now.getTime() - 7 * 86400000
      : range === "30d"
        ? now.getTime() - 30 * 86400000
        : range === "90d"
          ? now.getTime() - 90 * 86400000
          : 0;

  const filtered = completedAll.filter(
    (entry) => new Date(entry.session.started_at).getTime() >= cutoffMs
  );

  let totalVolumeKg = 0;
  let effectiveSets = 0;
  let totalMinutes = 0;
  const allRirs: number[] = [];

  const recordsMap = new Map<string, PersonalRecordRow>();
  const muscleWeekMap = new Map<string, MuscleVolumePoint>();
  const progressions: AnalyticsDashboardData["exerciseProgressions"] = {};
  const rirFatigue: RirFatiguePoint[] = [];
  const recentSessions: SessionSummaryItem[] = [];

  for (const entry of filtered) {
    const s = entry.session;
    const bw = s.bodyweight_kg_snapshot ?? fallbackBodyweightKg;
    const startMs = new Date(s.started_at).getTime();
    const endMs = s.ended_at ? new Date(s.ended_at).getTime() : startMs + 45 * 60000;
    totalMinutes += Math.max(5, Math.min(300, Math.round((endMs - startMs) / 60000)));

    const weekKey = getIsoWeekKey(s.started_at);
    const sessionRirs: number[] = [];
    let sessionSets = 0;
    let sessionVol = 0;

    for (const item of entry.items) {
      const ex = item.exercise;
      let exMaxWeight = 0;
      let exBest1Rm = 0;
      let exVolume = 0;

      for (const set of item.sets) {
        if (!set.is_completed) continue;
        sessionSets += 1;
        if (set.set_type === "warmup") continue;

        effectiveSets += 1;
        const load = getEffectiveLoadKg(ex.tracking_type, set, bw);
        const reps = set.reps ?? 0;
        const vol = getSetVolumeKg(ex.tracking_type, set, bw);
        const e1rm = calculateEpley1RM(load, reps);

        totalVolumeKg += vol;
        sessionVol += vol;
        exVolume += vol;
        if (load > exMaxWeight) exMaxWeight = load;
        if (e1rm > exBest1Rm) exBest1Rm = e1rm;

        if (set.rir !== null && set.rir !== undefined) {
          allRirs.push(set.rir);
          sessionRirs.push(set.rir);
        }

        // PRs por ejercicio
        const existing = recordsMap.get(ex.id);
        if (!existing) {
          recordsMap.set(ex.id, {
            exerciseId: ex.id,
            exerciseName: ex.name_es,
            primaryMuscle: ex.primary_muscle,
            modality: ex.modality,
            trackingType: ex.tracking_type,
            maxWeightKg: load,
            bestSetVolumeKg: vol,
            bestEstimated1RmKg: e1rm,
            bestReps: reps,
            achievedAt: s.started_at,
            unit,
          });
        } else {
          if (
            e1rm > existing.bestEstimated1RmKg ||
            load > existing.maxWeightKg ||
            vol > existing.bestSetVolumeKg ||
            reps > existing.bestReps
          ) {
            recordsMap.set(ex.id, {
              ...existing,
              maxWeightKg: Math.max(existing.maxWeightKg, load),
              bestSetVolumeKg: Math.max(existing.bestSetVolumeKg, vol),
              bestEstimated1RmKg: Math.max(existing.bestEstimated1RmKg, e1rm),
              bestReps: Math.max(existing.bestReps, reps),
              achievedAt:
                e1rm >= existing.bestEstimated1RmKg ? s.started_at : existing.achievedAt,
            });
          }
        }

        // Volumen semanal por grupo muscular
        const mwKey = `${weekKey}::${ex.primary_muscle}`;
        const prevMw = muscleWeekMap.get(mwKey);
        if (prevMw) {
          prevMw.effectiveSets += 1;
          prevMw.volumeKg += vol;
        } else {
          muscleWeekMap.set(mwKey, {
            weekKey,
            weekLabel: weekKey.split("-")[1] ?? weekKey,
            muscle: ex.primary_muscle,
            effectiveSets: 1,
            volumeKg: vol,
          });
        }
      }

      if (exMaxWeight > 0 || exVolume > 0) {
        if (!progressions[ex.id]) {
          progressions[ex.id] = {
            exerciseId: ex.id,
            name: ex.name_es,
            primaryMuscle: ex.primary_muscle,
            trackingType: ex.tracking_type,
            points: [],
          };
        }
        const pt: ExerciseProgressionSeriesPoint = {
          date: s.started_at,
          label: formatDayMonthEs(s.started_at),
          maxWeightKg: Math.round(exMaxWeight * 10) / 10,
          estimated1RmKg: Math.round(exBest1Rm * 10) / 10,
          volumeKg: Math.round(exVolume),
        };
        progressions[ex.id].points.push(pt);
      }
    }

    const avgSessionRir =
      sessionRirs.length > 0
        ? Math.round(
            (sessionRirs.reduce((a, b) => a + b, 0) / sessionRirs.length) * 10
          ) / 10
        : null;

    rirFatigue.push({
      sessionId: s.id,
      date: s.started_at,
      label: formatDayMonthEs(s.started_at),
      avgRir: avgSessionRir,
      fatigue: s.perceived_fatigue,
      energy: s.pre_energy_level,
      sleep: s.sleep_quality,
      soreness: s.muscle_soreness,
      feeling: s.overall_feeling,
    });

    recentSessions.push({
      id: s.id,
      title: s.title,
      session_type: s.session_type,
      started_at: s.started_at,
      ended_at: s.ended_at,
      status: s.status,
      overall_feeling: s.overall_feeling,
      pre_energy_level: s.pre_energy_level,
      perceived_fatigue: s.perceived_fatigue,
      total_sets: sessionSets,
      total_volume_kg: Math.round(sessionVol),
      exercise_count: entry.items.length,
    });
  }

  // Detectar posibles señales de fatiga acumulada / sobreentrenamiento
  const latestWithFatigue = rirFatigue
    .filter((pt) => pt.fatigue !== null)
    .slice(-3);
  const highFatigueCount = latestWithFatigue.filter(
    (pt) => (pt.fatigue ?? 0) >= 4
  ).length;
  const lowRirCount = latestWithFatigue.filter(
    (pt) => pt.avgRir !== null && pt.avgRir <= 1
  ).length;

  let overtrainingWarning: string | null = null;
  if (latestWithFatigue.length >= 2 && highFatigueCount >= 2 && lowRirCount >= 1) {
    overtrainingWarning =
      "Tus últimas sesiones combinan fatiga alta (≥ 4/5) con RIR muy cercano al fallo (≤ 1). Considera programar una descarga o añadir 1 día extra de recuperación.";
  }

  return {
    kpis: {
      totalSessions: filtered.length,
      weeklyStreak: calculateWeeklyStreak(
        completedAll.map((item) => item.session.started_at),
        now
      ),
      totalVolumeKg: Math.round(totalVolumeKg),
      effectiveSets,
      avgRir:
        allRirs.length > 0
          ? Math.round((allRirs.reduce((a, b) => a + b, 0) / allRirs.length) * 10) / 10
          : null,
      totalMinutes,
      prCount: recordsMap.size,
    },
    records: Array.from(recordsMap.values()).sort(
      (a, b) => b.bestEstimated1RmKg - a.bestEstimated1RmKg
    ),
    muscleVolumes: Array.from(muscleWeekMap.values()),
    rirFatigue,
    exerciseProgressions: progressions,
    overtrainingWarning,
    recentSessions: recentSessions.reverse(),
  };
}

export async function loadUserAnalyticsData(
  supabase: SupabaseClient<Database>,
  userId: string,
  unit: UnitPreference,
  fallbackBodyweightKg: number | null,
  range: AnalyticsRangeKey
): Promise<AnalyticsDashboardData> {
  const { data: sessions } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "completed")
    .order("started_at", { ascending: true });

  if (!sessions || sessions.length === 0) {
    return computeAnalyticsFromSessions([], unit, fallbackBodyweightKg, range);
  }

  const sessionIds = sessions.map((s) => s.id);
  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select("*, exercise:exercises(*)")
    .in("session_id", sessionIds)
    .order("order_index", { ascending: true });

  const seIds = (sessionExercises ?? []).map((se) => se.id);
  const { data: sets } = seIds.length
    ? await supabase
        .from("workout_sets")
        .select("*")
        .in("session_exercise_id", seIds)
        .eq("is_completed", true)
    : { data: [] as WorkoutSetRow[] };

  const setsBySe = new Map<string, WorkoutSetRow[]>();
  for (const s of sets ?? []) {
    const list = setsBySe.get(s.session_exercise_id) ?? [];
    list.push(s);
    setsBySe.set(s.session_exercise_id, list);
  }

  const itemsBySession = new Map<string, EnrichedSessionData["items"]>();
  for (const se of sessionExercises ?? []) {
    const ex = se.exercise as unknown as ExerciseRow | null;
    if (!ex) continue;
    const list = itemsBySession.get(se.session_id) ?? [];
    list.push({
      exercise: ex,
      sets: setsBySe.get(se.id) ?? [],
    });
    itemsBySession.set(se.session_id, list);
  }

  const enriched: EnrichedSessionData[] = sessions.map((session) => ({
    session,
    items: itemsBySession.get(session.id) ?? [],
  }));

  return computeAnalyticsFromSessions(enriched, unit, fallbackBodyweightKg, range);
}

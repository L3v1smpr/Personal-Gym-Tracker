import { notFound } from "next/navigation";
import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { getExerciseMediaProvider } from "@/services/media";
import {
  calculateEpley1RM,
  getEffectiveLoadKg,
  getSetVolumeKg,
} from "@/lib/training/metrics";
import type { WorkoutSetRow } from "@/types/database";
import type { ExerciseHistoryPoint } from "@/types/workout";
import { ExerciseDetailView } from "@/components/exercises/exercise-detail-view";

export const metadata = {
  title: "Detalle de ejercicio",
};

export default async function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile, supabase } = await requireAuthenticatedContext();

  const { data: exercise } = await supabase
    .from("exercises")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!exercise) {
    notFound();
  }

  const provider = getExerciseMediaProvider();
  const media = await provider.resolve({
    id: exercise.id,
    canonicalNameEn: exercise.canonical_name_en,
    aliasesEn: exercise.aliases_en ?? [],
    movekitExerciseId: exercise.movekit_exercise_id,
  });

  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select(
      "id, session:workout_sessions!inner(id, started_at, status, user_id, bodyweight_kg_snapshot)"
    )
    .eq("exercise_id", exercise.id)
    .eq("session.user_id", user.id)
    .eq("session.status", "completed");

  const seIds = (sessionExercises ?? []).map((se) => se.id);
  const { data: sets } = seIds.length
    ? await supabase
        .from("workout_sets")
        .select("*")
        .in("session_exercise_id", seIds)
        .eq("is_completed", true)
        .order("set_number", { ascending: true })
    : { data: [] as WorkoutSetRow[] };

  const setsBySe = new Map<string, WorkoutSetRow[]>();
  for (const s of sets ?? []) {
    const list = setsBySe.get(s.session_exercise_id) ?? [];
    list.push(s);
    setsBySe.set(s.session_exercise_id, list);
  }

  const history: ExerciseHistoryPoint[] = [];
  for (const se of sessionExercises ?? []) {
    const session = se.session as unknown as {
      id: string;
      started_at: string;
      bodyweight_kg_snapshot: number | null;
    } | null;
    if (!session) continue;
    const exSets = setsBySe.get(se.id) ?? [];
    if (exSets.length === 0) continue;

    const bw = session.bodyweight_kg_snapshot ?? profile.bodyweight_kg;
    let bestWeightKg = 0;
    let estimated1RmKg = 0;
    let totalVolumeKg = 0;
    let bestReps = 0;
    const rirs: number[] = [];

    for (const s of exSets) {
      if (s.set_type === "warmup") continue;
      const load = getEffectiveLoadKg(exercise.tracking_type, s, bw);
      const reps = s.reps ?? 0;
      if (load > bestWeightKg) bestWeightKg = load;
      if (reps > bestReps) bestReps = reps;
      const e1rm = calculateEpley1RM(load, reps);
      if (e1rm > estimated1RmKg) estimated1RmKg = e1rm;
      totalVolumeKg += getSetVolumeKg(exercise.tracking_type, s, bw);
      if (s.rir !== null) rirs.push(s.rir);
    }

    history.push({
      sessionId: session.id,
      date: session.started_at,
      bestWeightKg,
      estimated1RmKg,
      totalVolumeKg: Math.round(totalVolumeKg),
      bestReps,
      avgRir:
        rirs.length > 0
          ? Math.round((rirs.reduce((a, b) => a + b, 0) / rirs.length) * 10) / 10
          : null,
      sets: exSets,
    });
  }

  history.sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <ExerciseDetailView
      exercise={exercise}
      media={media}
      history={history}
      unit={profile.preferred_unit}
      bodyweightKg={profile.bodyweight_kg}
    />
  );
}

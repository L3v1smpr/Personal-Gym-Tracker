import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  ExerciseRow,
  SessionType,
  SetProtocol,
  WorkoutSetRow,
} from "@/types/database";
import type {
  ActiveWorkoutSession,
  PreviousSetSnapshot,
  SessionExerciseWithDetail,
  SessionSummaryItem,
  WorkoutTemplateWithExercises,
} from "@/types/workout";
import { getSetVolumeKg } from "@/lib/training/metrics";
import { buildLadderReps } from "@/lib/training/programs";
import { isSupabaseSchemaMissingError } from "@/lib/supabase/auth-errors";

export async function startSessionFromTemplate(
  supabase: SupabaseClient<Database>,
  params: {
    userId: string;
    template: WorkoutTemplateWithExercises;
    bodyweightKg: number | null;
  }
): Promise<string> {
  const baseSessionInsert: Database["public"]["Tables"]["workout_sessions"]["Insert"] = {
    user_id: params.userId,
    template_id: params.template.id,
    title: params.template.name,
    session_type: params.template.session_type,
    status: "in_progress",
    bodyweight_kg_snapshot: params.bodyweightKg,
  };

  let sessionRes = await supabase
    .from("workout_sessions")
    .insert({
      ...baseSessionInsert,
      warmup_notes: params.template.warmup_notes ?? null,
      safety_notes: params.template.safety_notes ?? null,
    })
    .select("id")
    .single();

  if (sessionRes.error && isSupabaseSchemaMissingError(sessionRes.error)) {
    sessionRes = await supabase
      .from("workout_sessions")
      .insert(baseSessionInsert)
      .select("id")
      .single();
  }

  const session = sessionRes.data;
  if (sessionRes.error || !session) {
    throw sessionRes.error ?? new Error("No se pudo iniciar la sesión.");
  }

  if (params.template.exercises.length > 0) {
    const baseExercises = params.template.exercises.map((item, idx) => ({
      session_id: session.id,
      exercise_id: item.exercise_id,
      order_index: idx,
      superset_group: item.superset_group,
      target_rest_seconds: item.target_rest_seconds,
      target_reps_min: item.target_reps_min,
      target_reps_max: item.target_reps_max,
      target_rir: item.target_rir,
      target_duration_seconds: item.target_duration_seconds,
      notes: item.notes,
    }));

    const extendedExercises = params.template.exercises.map((item, idx) => ({
      ...baseExercises[idx],
      target_weight_kg: item.target_weight_kg ?? null,
      tempo: item.tempo ?? null,
      set_protocol: (item.set_protocol ?? "standard") as SetProtocol,
    }));

    let seRes = await supabase
      .from("session_exercises")
      .insert(extendedExercises)
      .select("id, exercise_id, order_index");

    if (seRes.error && isSupabaseSchemaMissingError(seRes.error)) {
      seRes = await supabase
        .from("session_exercises")
        .insert(baseExercises)
        .select("id, exercise_id, order_index");
    }

    if (seRes.error) throw seRes.error;
    const insertedExercises = seRes.data;

    const seByOrder = new Map(
      (insertedExercises ?? []).map((se) => [se.order_index, se])
    );

    // Pre-cargar series objetivo con valores sugeridos de la última sesión o carga objetivo
    const setsToInsert: Database["public"]["Tables"]["workout_sets"]["Insert"][] = [];

    for (let idx = 0; idx < params.template.exercises.length; idx += 1) {
      const tplEx = params.template.exercises[idx];
      const se = seByOrder.get(idx);
      if (!se) continue;

      const { data: lastSets } = await supabase.rpc("get_last_exercise_sets", {
        p_exercise_id: tplEx.exercise_id,
        p_exclude_session_id: session.id,
      });

      const workingHistory = (lastSets ?? []).filter((s) => s.set_type !== "warmup");
      const protocol = tplEx.set_protocol ?? "standard";
      const isTimeBased =
        tplEx.exercise.tracking_type === "duration_only" ||
        tplEx.exercise.tracking_type === "distance_duration";

      const ladderReps =
        protocol === "ladder_3_7" && !isTimeBased
          ? buildLadderReps(tplEx.target_sets)
          : null;
      const targetSets = ladderReps ? ladderReps.length : Math.max(1, tplEx.target_sets);

      for (let setNum = 1; setNum <= targetSets; setNum += 1) {
        const ref = workingHistory[setNum - 1] ?? workingHistory[workingHistory.length - 1];
        const fallbackWeight =
          tplEx.target_weight_kg !== null && tplEx.target_weight_kg !== undefined
            ? Number(tplEx.target_weight_kg)
            : null;
        setsToInsert.push({
          session_exercise_id: se.id,
          set_number: setNum,
          set_type: "working",
          weight_kg:
            tplEx.exercise.tracking_type === "weight_reps"
              ? (ref?.weight_kg ?? fallbackWeight)
              : null,
          added_weight_kg:
            tplEx.exercise.tracking_type === "weighted_bodyweight_reps"
              ? (ref?.added_weight_kg ?? fallbackWeight ?? 0)
              : null,
          assisted_weight_kg:
            tplEx.exercise.tracking_type === "assisted_bodyweight_reps"
              ? (ref?.assisted_weight_kg ?? fallbackWeight ?? 0)
              : null,
          reps: isTimeBased
            ? null
            : ladderReps
              ? ladderReps[setNum - 1]
              : (ref?.reps ?? tplEx.target_reps_min ?? null),
          duration_seconds: isTimeBased
            ? (ref?.duration_seconds ?? tplEx.target_duration_seconds ?? 60)
            : null,
          distance_km:
            tplEx.exercise.tracking_type === "distance_duration"
              ? (ref?.distance_km ?? null)
              : null,
          rir: tplEx.target_rir ?? ref?.rir ?? 2,
          is_completed: false,
        });
      }
    }

    if (setsToInsert.length > 0) {
      await supabase.from("workout_sets").insert(setsToInsert);
    }
  }

  return session.id;
}

export async function startFreeSession(
  supabase: SupabaseClient<Database>,
  params: {
    userId: string;
    title: string;
    sessionType: SessionType;
    bodyweightKg: number | null;
  }
): Promise<string> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: params.userId,
      template_id: null,
      title: params.title.trim() || "Entrenamiento libre",
      session_type: params.sessionType,
      status: "in_progress",
      bodyweight_kg_snapshot: params.bodyweightKg,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw error ?? new Error("No se pudo iniciar la sesión libre.");
  }
  return data.id;
}

export async function fetchPreviousSetsForExercise(
  supabase: SupabaseClient<Database>,
  exerciseId: string,
  excludeSessionId?: string | null
): Promise<PreviousSetSnapshot[]> {
  const { data, error } = await supabase.rpc("get_last_exercise_sets", {
    p_exercise_id: exerciseId,
    p_exclude_session_id: excludeSessionId ?? null,
  });

  if (error || !data) return [];
  return data.map((row) => ({
    sessionId: row.session_id,
    sessionDate: row.session_date,
    bodyweightKgSnapshot: row.bodyweight_kg_snapshot,
    setNumber: row.set_number,
    setType: row.set_type,
    weightKg: row.weight_kg,
    addedWeightKg: row.added_weight_kg,
    assistedWeightKg: row.assisted_weight_kg,
    reps: row.reps,
    durationSeconds: row.duration_seconds,
    distanceKm: row.distance_km,
    rir: row.rir,
    rpe: row.rpe,
  }));
}

export async function getActiveSessionById(
  supabase: SupabaseClient<Database>,
  sessionId: string
): Promise<ActiveWorkoutSession | null> {
  const { data: session, error } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle();

  if (error || !session) return null;

  const { data: sessionExercises } = await supabase
    .from("session_exercises")
    .select("*, exercise:exercises(*)")
    .eq("session_id", session.id)
    .order("order_index", { ascending: true });

  const seIds = (sessionExercises ?? []).map((se) => se.id);
  const { data: allSets } = seIds.length
    ? await supabase
        .from("workout_sets")
        .select("*")
        .in("session_exercise_id", seIds)
        .order("set_number", { ascending: true })
    : { data: [] as WorkoutSetRow[] };

  const setsBySe = new Map<string, WorkoutSetRow[]>();
  for (const s of allSets ?? []) {
    const list = setsBySe.get(s.session_exercise_id) ?? [];
    list.push(s);
    setsBySe.set(s.session_exercise_id, list);
  }

  const uniqueExerciseIds = Array.from(
    new Set((sessionExercises ?? []).map((se) => se.exercise_id))
  );
  const prevEntries = await Promise.all(
    uniqueExerciseIds.map(async (exId) => ({
      exId,
      sets: await fetchPreviousSetsForExercise(supabase, exId, session.id),
    }))
  );
  const prevMap = new Map(prevEntries.map((item) => [item.exId, item.sets]));

  const exercises: SessionExerciseWithDetail[] = [];
  for (const row of sessionExercises ?? []) {
    const ex = row.exercise as unknown as ExerciseRow | null;
    if (!ex) continue;
    exercises.push({
      id: row.id,
      session_id: row.session_id,
      exercise_id: row.exercise_id,
      order_index: row.order_index,
      superset_group: row.superset_group,
      target_rest_seconds: row.target_rest_seconds,
      target_reps_min: row.target_reps_min,
      target_reps_max: row.target_reps_max,
      target_rir: row.target_rir,
      target_duration_seconds: row.target_duration_seconds,
      target_weight_kg: row.target_weight_kg ?? null,
      tempo: row.tempo ?? null,
      set_protocol: (row.set_protocol ?? "standard") as SetProtocol,
      notes: row.notes,
      created_at: row.created_at,
      exercise: ex,
      sets: setsBySe.get(row.id) ?? [],
      previousSets: prevMap.get(row.exercise_id) ?? [],
    });
  }

  return {
    ...session,
    warmup_notes: session.warmup_notes ?? null,
    safety_notes: session.safety_notes ?? null,
    exercises,
  };
}

export async function listRecentSessionSummaries(
  supabase: SupabaseClient<Database>,
  userId: string,
  limit = 10
): Promise<SessionSummaryItem[]> {
  const { data: sessions } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);

  if (!sessions || sessions.length === 0) return [];
  const sessionIds = sessions.map((s) => s.id);

  const { data: ses } = await supabase
    .from("session_exercises")
    .select("id, session_id, exercise:exercises(tracking_type)")
    .in("session_id", sessionIds);

  const seIds = (ses ?? []).map((se) => se.id);
  const { data: sets } = seIds.length
    ? await supabase
        .from("workout_sets")
        .select("*")
        .in("session_exercise_id", seIds)
        .eq("is_completed", true)
    : { data: [] as WorkoutSetRow[] };

  const seSessionMap = new Map<string, { sessionId: string; trackingType: ExerciseRow["tracking_type"] }>();
  const countBySession = new Map<string, number>();

  for (const se of ses ?? []) {
    const ex = se.exercise as unknown as { tracking_type: ExerciseRow["tracking_type"] } | null;
    if (!ex) continue;
    seSessionMap.set(se.id, { sessionId: se.session_id, trackingType: ex.tracking_type });
    countBySession.set(se.session_id, (countBySession.get(se.session_id) ?? 0) + 1);
  }

  const bwBySession = new Map(sessions.map((s) => [s.id, s.bodyweight_kg_snapshot]));
  const totalSetsBySession = new Map<string, number>();
  const totalVolBySession = new Map<string, number>();

  for (const set of sets ?? []) {
    const meta = seSessionMap.get(set.session_exercise_id);
    if (!meta) continue;
    totalSetsBySession.set(
      meta.sessionId,
      (totalSetsBySession.get(meta.sessionId) ?? 0) + 1
    );
    if (set.set_type !== "warmup") {
      const vol = getSetVolumeKg(
        meta.trackingType,
        set,
        bwBySession.get(meta.sessionId) ?? null
      );
      totalVolBySession.set(
        meta.sessionId,
        (totalVolBySession.get(meta.sessionId) ?? 0) + vol
      );
    }
  }

  return sessions.map((s) => ({
    id: s.id,
    title: s.title,
    session_type: s.session_type,
    started_at: s.started_at,
    ended_at: s.ended_at,
    status: s.status,
    overall_feeling: s.overall_feeling,
    pre_energy_level: s.pre_energy_level,
    perceived_fatigue: s.perceived_fatigue,
    total_sets: totalSetsBySession.get(s.id) ?? 0,
    total_volume_kg: Math.round(totalVolBySession.get(s.id) ?? 0),
    exercise_count: countBySession.get(s.id) ?? 0,
  }));
}

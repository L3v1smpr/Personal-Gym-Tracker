import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, ExerciseRow, SessionType } from "@/types/database";
import type { WorkoutTemplateWithExercises } from "@/types/workout";

export async function listUserTemplates(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<WorkoutTemplateWithExercises[]> {
  const { data: templates, error } = await supabase
    .from("workout_templates")
    .select("*")
    .eq("user_id", userId)
    .eq("is_archived", false)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw error;
  if (!templates || templates.length === 0) return [];

  const templateIds = templates.map((t) => t.id);
  const { data: items, error: itemsError } = await supabase
    .from("template_exercises")
    .select("*, exercise:exercises(*)")
    .in("template_id", templateIds)
    .order("order_index", { ascending: true });

  if (itemsError) throw itemsError;

  const grouped = new Map<
    string,
    WorkoutTemplateWithExercises["exercises"]
  >();

  for (const row of items ?? []) {
    const exercise = row.exercise as unknown as ExerciseRow | null;
    if (!exercise) continue;
    const list = grouped.get(row.template_id) ?? [];
    list.push({
      id: row.id,
      template_id: row.template_id,
      exercise_id: row.exercise_id,
      order_index: row.order_index,
      superset_group: row.superset_group,
      target_sets: row.target_sets,
      target_reps_min: row.target_reps_min,
      target_reps_max: row.target_reps_max,
      target_duration_seconds: row.target_duration_seconds,
      target_rir: row.target_rir,
      target_rest_seconds: row.target_rest_seconds,
      notes: row.notes,
      created_at: row.created_at,
      exercise,
    });
    grouped.set(row.template_id, list);
  }

  return templates.map((tpl) => ({
    ...tpl,
    exercises: grouped.get(tpl.id) ?? [],
  }));
}

export async function getTemplateById(
  supabase: SupabaseClient<Database>,
  templateId: string
): Promise<WorkoutTemplateWithExercises | null> {
  const { data: tpl, error } = await supabase
    .from("workout_templates")
    .select("*")
    .eq("id", templateId)
    .maybeSingle();

  if (error || !tpl) return null;

  const { data: items } = await supabase
    .from("template_exercises")
    .select("*, exercise:exercises(*)")
    .eq("template_id", tpl.id)
    .order("order_index", { ascending: true });

  const exercises: WorkoutTemplateWithExercises["exercises"] = [];
  for (const row of items ?? []) {
    const exercise = row.exercise as unknown as ExerciseRow | null;
    if (!exercise) continue;
    exercises.push({
      id: row.id,
      template_id: row.template_id,
      exercise_id: row.exercise_id,
      order_index: row.order_index,
      superset_group: row.superset_group,
      target_sets: row.target_sets,
      target_reps_min: row.target_reps_min,
      target_reps_max: row.target_reps_max,
      target_duration_seconds: row.target_duration_seconds,
      target_rir: row.target_rir,
      target_rest_seconds: row.target_rest_seconds,
      notes: row.notes,
      created_at: row.created_at,
      exercise,
    });
  }

  return { ...tpl, exercises };
}

export interface SaveTemplateExerciseInput {
  exercise_id: string;
  superset_group: string | null;
  target_sets: number;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_duration_seconds: number | null;
  target_rir: number | null;
  target_rest_seconds: number;
  notes: string | null;
}

export interface SaveTemplatePayload {
  id?: string;
  user_id: string;
  name: string;
  description: string | null;
  session_type: SessionType;
  estimated_duration_min: number | null;
  exercises: SaveTemplateExerciseInput[];
}

export async function saveTemplate(
  supabase: SupabaseClient<Database>,
  payload: SaveTemplatePayload
): Promise<string> {
  let templateId = payload.id;

  if (templateId) {
    const { error } = await supabase
      .from("workout_templates")
      .update({
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
        session_type: payload.session_type,
        estimated_duration_min: payload.estimated_duration_min,
      })
      .eq("id", templateId);
    if (error) throw error;

    await supabase.from("template_exercises").delete().eq("template_id", templateId);
  } else {
    const { data, error } = await supabase
      .from("workout_templates")
      .insert({
        user_id: payload.user_id,
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
        session_type: payload.session_type,
        estimated_duration_min: payload.estimated_duration_min,
      })
      .select("id")
      .single();
    if (error || !data) throw error ?? new Error("No se pudo crear la rutina.");
    templateId = data.id;
  }

  if (payload.exercises.length > 0) {
    const { error: exErr } = await supabase.from("template_exercises").insert(
      payload.exercises.map((item, idx) => ({
        template_id: templateId!,
        exercise_id: item.exercise_id,
        order_index: idx,
        superset_group: item.superset_group || null,
        target_sets: Math.max(1, Math.min(30, item.target_sets)),
        target_reps_min: item.target_reps_min,
        target_reps_max: item.target_reps_max,
        target_duration_seconds: item.target_duration_seconds,
        target_rir: item.target_rir,
        target_rest_seconds: Math.max(10, Math.min(600, item.target_rest_seconds)),
        notes: item.notes?.trim() || null,
      }))
    );
    if (exErr) throw exErr;
  }

  return templateId;
}

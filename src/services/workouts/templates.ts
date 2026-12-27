import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  ExerciseModality,
  ExerciseRow,
  ExerciseTrackingType,
  SessionType,
  SetProtocol,
} from "@/types/database";
import type { WorkoutTemplateWithExercises } from "@/types/workout";
import {
  formatSupabaseDbErrorEs,
  isSupabaseSchemaMissingError,
} from "@/lib/supabase/auth-errors";

function mapTemplateExerciseRow(
  row: Database["public"]["Tables"]["template_exercises"]["Row"] & {
    exercise: unknown;
  }
) {
  const exercise = row.exercise as ExerciseRow | null;
  if (!exercise) return null;
  return {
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
    target_weight_kg: row.target_weight_kg ?? null,
    tempo: row.tempo ?? null,
    set_protocol: (row.set_protocol ?? "standard") as SetProtocol,
    notes: row.notes,
    created_at: row.created_at,
    exercise,
  };
}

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

  const grouped = new Map<string, WorkoutTemplateWithExercises["exercises"]>();

  for (const row of items ?? []) {
    const mapped = mapTemplateExerciseRow(row);
    if (!mapped) continue;
    const list = grouped.get(row.template_id) ?? [];
    list.push(mapped);
    grouped.set(row.template_id, list);
  }

  return templates.map((tpl) => ({
    ...tpl,
    phase_id: tpl.phase_id ?? null,
    day_of_week: tpl.day_of_week ?? null,
    warmup_notes: tpl.warmup_notes ?? null,
    safety_notes: tpl.safety_notes ?? null,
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
    const mapped = mapTemplateExerciseRow(row);
    if (mapped) exercises.push(mapped);
  }

  return {
    ...tpl,
    phase_id: tpl.phase_id ?? null,
    day_of_week: tpl.day_of_week ?? null,
    warmup_notes: tpl.warmup_notes ?? null,
    safety_notes: tpl.safety_notes ?? null,
    exercises,
  };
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
  target_weight_kg?: number | null;
  tempo?: string | null;
  set_protocol?: SetProtocol;
  notes: string | null;
}

export interface SaveTemplatePayload {
  id?: string;
  user_id: string;
  name: string;
  description: string | null;
  session_type: SessionType;
  estimated_duration_min: number | null;
  phase_id?: string | null;
  day_of_week?: number | null;
  warmup_notes?: string | null;
  safety_notes?: string | null;
  exercises: SaveTemplateExerciseInput[];
}

function hasAdvancedTemplateFields(payload: SaveTemplatePayload): boolean {
  return Boolean(
    payload.phase_id ||
      payload.day_of_week ||
      payload.warmup_notes?.trim() ||
      payload.safety_notes?.trim()
  );
}

function hasAdvancedExerciseFields(items: SaveTemplateExerciseInput[]): boolean {
  return items.some(
    (item) =>
      (item.target_weight_kg !== null && item.target_weight_kg !== undefined) ||
      Boolean(item.tempo?.trim()) ||
      (item.set_protocol && item.set_protocol !== "standard")
  );
}

export async function saveTemplate(
  supabase: SupabaseClient<Database>,
  payload: SaveTemplatePayload
): Promise<string> {
  let templateId = payload.id;

  const baseTplFields = {
    name: payload.name.trim(),
    description: payload.description?.trim() || null,
    session_type: payload.session_type,
    estimated_duration_min: payload.estimated_duration_min,
  };

  const extendedTplFields = {
    ...baseTplFields,
    phase_id: payload.phase_id || null,
    day_of_week: payload.day_of_week ?? null,
    warmup_notes: payload.warmup_notes?.trim() || null,
    safety_notes: payload.safety_notes?.trim() || null,
  };

  if (templateId) {
    let { error } = await supabase
      .from("workout_templates")
      .update(extendedTplFields)
      .eq("id", templateId);

    if (error && isSupabaseSchemaMissingError(error)) {
      if (hasAdvancedTemplateFields(payload)) {
        throw new Error(
          formatSupabaseDbErrorEs(
            error,
            "Para guardar fase, día, calentamiento o seguridad debes ejecutar la migración SQL 005 en Supabase."
          )
        );
      }
      const retry = await supabase
        .from("workout_templates")
        .update(baseTplFields)
        .eq("id", templateId);
      error = retry.error;
    }

    if (error) throw error;

    await supabase.from("template_exercises").delete().eq("template_id", templateId);
  } else {
    let insertRes = await supabase
      .from("workout_templates")
      .insert({
        user_id: payload.user_id,
        ...extendedTplFields,
      })
      .select("id")
      .single();

    if (insertRes.error && isSupabaseSchemaMissingError(insertRes.error)) {
      if (hasAdvancedTemplateFields(payload)) {
        throw new Error(
          formatSupabaseDbErrorEs(
            insertRes.error,
            "Para guardar fase, día, calentamiento o seguridad debes ejecutar la migración SQL 005 en Supabase."
          )
        );
      }
      insertRes = await supabase
        .from("workout_templates")
        .insert({
          user_id: payload.user_id,
          ...baseTplFields,
        })
        .select("id")
        .single();
    }

    if (insertRes.error || !insertRes.data) {
      throw insertRes.error ?? new Error("No se pudo crear la rutina.");
    }
    templateId = insertRes.data.id;
  }

  if (payload.exercises.length > 0) {
    const baseRows = payload.exercises.map((item, idx) => ({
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
    }));

    const extendedRows = payload.exercises.map((item, idx) => ({
      ...baseRows[idx],
      target_weight_kg:
        item.target_weight_kg !== null && item.target_weight_kg !== undefined
          ? item.target_weight_kg
          : null,
      tempo: item.tempo?.trim() || null,
      set_protocol: item.set_protocol ?? "standard",
    }));

    let { error: exErr } = await supabase
      .from("template_exercises")
      .insert(extendedRows);

    if (exErr && isSupabaseSchemaMissingError(exErr)) {
      if (hasAdvancedExerciseFields(payload.exercises)) {
        throw new Error(
          formatSupabaseDbErrorEs(
            exErr,
            "Para guardar carga objetivo, tempo o protocolo (Escalera 3-7 / AMRAP / Intervalos) debes ejecutar la migración SQL 005 en Supabase."
          )
        );
      }
      const retry = await supabase.from("template_exercises").insert(baseRows);
      exErr = retry.error;
    }

    if (exErr) throw exErr;
  }

  return templateId;
}

export interface BatchImportCustomExerciseInput {
  key: string;
  name_es: string;
  canonical_name_en: string;
  primary_muscle: string;
  modality: ExerciseModality;
  tracking_type: ExerciseTrackingType;
  equipment: string;
}

export interface BatchImportTemplateExerciseInput
  extends Omit<SaveTemplateExerciseInput, "exercise_id"> {
  exercise_id: string | null;
  custom_exercise_key?: string | null;
}

export interface BatchImportTemplateInput {
  existing_template_id?: string | null;
  name: string;
  description: string | null;
  session_type: SessionType;
  estimated_duration_min: number | null;
  phase_id: string | null;
  day_of_week: number | null;
  warmup_notes: string | null;
  safety_notes: string | null;
  exercises: BatchImportTemplateExerciseInput[];
}

export async function importTemplatesBatch(
  supabase: SupabaseClient<Database>,
  params: {
    userId: string;
    customExercises: BatchImportCustomExerciseInput[];
    templates: BatchImportTemplateInput[];
  }
): Promise<{ createdExercises: number; importedTemplates: number; updatedTemplates: number }> {
  const customIdMap = new Map<string, string>();
  let createdExercises = 0;

  for (const custom of params.customExercises) {
    const { data, error } = await supabase
      .from("exercises")
      .insert({
        user_id: params.userId,
        name_es: custom.name_es.trim(),
        canonical_name_en: custom.canonical_name_en.trim() || custom.name_es.trim(),
        aliases_es: [],
        aliases_en: [],
        primary_muscle: custom.primary_muscle,
        secondary_muscles: [],
        modality: custom.modality,
        tracking_type: custom.tracking_type,
        equipment: custom.equipment.trim() || "Equipo general",
        execution_cues: [],
      })
      .select("id")
      .single();

    if (error || !data) {
      throw error ?? new Error(`No se pudo crear el ejercicio "${custom.name_es}".`);
    }
    customIdMap.set(custom.key, data.id);
    createdExercises += 1;
  }

  let importedTemplates = 0;
  let updatedTemplates = 0;

  for (const tpl of params.templates) {
    const resolvedExercises: SaveTemplateExerciseInput[] = [];
    for (const item of tpl.exercises) {
      const exerciseId =
        item.exercise_id ??
        (item.custom_exercise_key ? customIdMap.get(item.custom_exercise_key) ?? null : null);
      if (!exerciseId) continue;
      resolvedExercises.push({
        exercise_id: exerciseId,
        superset_group: item.superset_group,
        target_sets: item.target_sets,
        target_reps_min: item.target_reps_min,
        target_reps_max: item.target_reps_max,
        target_duration_seconds: item.target_duration_seconds,
        target_rir: item.target_rir,
        target_rest_seconds: item.target_rest_seconds,
        target_weight_kg: item.target_weight_kg ?? null,
        tempo: item.tempo ?? null,
        set_protocol: item.set_protocol ?? "standard",
        notes: item.notes,
      });
    }

    if (resolvedExercises.length === 0) continue;

    await saveTemplate(supabase, {
      id: tpl.existing_template_id ?? undefined,
      user_id: params.userId,
      name: tpl.name,
      description: tpl.description,
      session_type: tpl.session_type,
      estimated_duration_min: tpl.estimated_duration_min,
      phase_id: tpl.phase_id,
      day_of_week: tpl.day_of_week,
      warmup_notes: tpl.warmup_notes,
      safety_notes: tpl.safety_notes,
      exercises: resolvedExercises,
    });

    if (tpl.existing_template_id) updatedTemplates += 1;
    else importedTemplates += 1;
  }

  return { createdExercises, importedTemplates, updatedTemplates };
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, TrainingPhaseRow } from "@/types/database";
import type { TrainingProgramWithPhases } from "@/types/workout";
import { isSupabaseSchemaMissingError } from "@/lib/supabase/auth-errors";

export interface ListUserProgramsResult {
  programs: TrainingProgramWithPhases[];
  migrationPending: boolean;
}

export async function listUserPrograms(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<ListUserProgramsResult> {
  const { data: programs, error } = await supabase
    .from("training_programs")
    .select("*")
    .eq("user_id", userId)
    .order("is_active", { ascending: false })
    .order("start_date", { ascending: false });

  if (error) {
    if (isSupabaseSchemaMissingError(error)) {
      return { programs: [], migrationPending: true };
    }
    throw error;
  }

  if (!programs || programs.length === 0) {
    return { programs: [], migrationPending: false };
  }

  const programIds = programs.map((p) => p.id);
  const { data: phases, error: phaseErr } = await supabase
    .from("training_phases")
    .select("*")
    .in("program_id", programIds)
    .order("phase_order", { ascending: true });

  if (phaseErr) {
    if (isSupabaseSchemaMissingError(phaseErr)) {
      return { programs: [], migrationPending: true };
    }
    throw phaseErr;
  }

  const grouped = new Map<string, TrainingPhaseRow[]>();
  for (const phase of phases ?? []) {
    const list = grouped.get(phase.program_id) ?? [];
    list.push(phase);
    grouped.set(phase.program_id, list);
  }

  return {
    programs: programs.map((program) => ({
      ...program,
      phases: grouped.get(program.id) ?? [],
    })),
    migrationPending: false,
  };
}

export interface SaveProgramPhaseInput {
  id?: string;
  name: string;
  duration_weeks: number;
  is_deload: boolean;
  focus: string | null;
}

export interface SaveTrainingProgramPayload {
  id?: string;
  user_id: string;
  name: string;
  description: string | null;
  start_date: string;
  is_active: boolean;
  phases: SaveProgramPhaseInput[];
}

export async function saveTrainingProgram(
  supabase: SupabaseClient<Database>,
  payload: SaveTrainingProgramPayload
): Promise<string> {
  let programId = payload.id;

  if (programId) {
    const { error } = await supabase
      .from("training_programs")
      .update({
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
        start_date: payload.start_date,
        is_active: payload.is_active,
      })
      .eq("id", programId);
    if (error) throw error;
  } else {
    const { data, error } = await supabase
      .from("training_programs")
      .insert({
        user_id: payload.user_id,
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
        start_date: payload.start_date,
        is_active: payload.is_active,
      })
      .select("id")
      .single();
    if (error || !data) throw error ?? new Error("No se pudo crear el programa.");
    programId = data.id;
  }

  if (payload.is_active) {
    await supabase
      .from("training_programs")
      .update({ is_active: false })
      .eq("user_id", payload.user_id)
      .neq("id", programId);
  }

  // Conservar IDs de fases existentes para no romper vínculos workout_templates.phase_id
  const { data: existingPhases, error: fetchErr } = await supabase
    .from("training_phases")
    .select("id")
    .eq("program_id", programId);
  if (fetchErr) throw fetchErr;

  const existingIds = new Set((existingPhases ?? []).map((p) => p.id));
  const keptIds = new Set<string>();

  for (let idx = 0; idx < payload.phases.length; idx += 1) {
    const item = payload.phases[idx];
    const safeWeeks = Math.max(1, Math.min(52, Math.round(item.duration_weeks || 4)));
    const safeName = item.name.trim() || `Fase ${idx + 1}`;

    if (item.id && existingIds.has(item.id)) {
      keptIds.add(item.id);
      const { error: updErr } = await supabase
        .from("training_phases")
        .update({
          name: safeName,
          phase_order: idx,
          duration_weeks: safeWeeks,
          is_deload: item.is_deload,
          focus: item.focus?.trim() || null,
        })
        .eq("id", item.id);
      if (updErr) throw updErr;
    } else {
      const { error: insErr } = await supabase.from("training_phases").insert({
        program_id: programId,
        user_id: payload.user_id,
        name: safeName,
        phase_order: idx,
        duration_weeks: safeWeeks,
        is_deload: item.is_deload,
        focus: item.focus?.trim() || null,
      });
      if (insErr) throw insErr;
    }
  }

  const idsToDelete = [...existingIds].filter((id) => !keptIds.has(id));
  if (idsToDelete.length > 0) {
    const { error: delErr } = await supabase
      .from("training_phases")
      .delete()
      .in("id", idsToDelete);
    if (delErr) throw delErr;
  }

  return programId;
}

export async function setActiveProgram(
  supabase: SupabaseClient<Database>,
  userId: string,
  programId: string
): Promise<void> {
  const { error: offErr } = await supabase
    .from("training_programs")
    .update({ is_active: false })
    .eq("user_id", userId)
    .neq("id", programId);
  if (offErr) throw offErr;

  const { error: onErr } = await supabase
    .from("training_programs")
    .update({ is_active: true })
    .eq("id", programId)
    .eq("user_id", userId);
  if (onErr) throw onErr;
}

export async function deleteTrainingProgram(
  supabase: SupabaseClient<Database>,
  programId: string
): Promise<void> {
  const { error } = await supabase
    .from("training_programs")
    .delete()
    .eq("id", programId);
  if (error) throw error;
}

export async function assignTemplateToSchedule(
  supabase: SupabaseClient<Database>,
  templateId: string,
  patch: { phase_id: string | null; day_of_week: number | null }
): Promise<void> {
  const { error } = await supabase
    .from("workout_templates")
    .update({
      phase_id: patch.phase_id,
      day_of_week: patch.day_of_week,
    })
    .eq("id", templateId);
  if (error) throw error;
}

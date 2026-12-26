import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, ExerciseRow } from "@/types/database";
import { normalizeSearch } from "@/lib/utils";

export function filterExercisesBilingual(
  exercises: ExerciseRow[],
  options: {
    query?: string;
    muscle?: string;
    modality?: string;
    equipment?: string;
    onlyCustom?: boolean;
  }
): ExerciseRow[] {
  const q = normalizeSearch(options.query ?? "");
  return exercises.filter((ex) => {
    if (options.onlyCustom && !ex.user_id) return false;
    if (options.muscle && options.muscle !== "all" && ex.primary_muscle !== options.muscle) {
      return false;
    }
    if (options.modality && options.modality !== "all" && ex.modality !== options.modality) {
      return false;
    }
    if (options.equipment && options.equipment !== "all" && ex.equipment !== options.equipment) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      ex.name_es,
      ex.canonical_name_en,
      ex.primary_muscle,
      ex.equipment,
      ...(ex.aliases_es ?? []),
      ...(ex.aliases_en ?? []),
      ...(ex.secondary_muscles ?? []),
    ]
      .map(normalizeSearch)
      .join(" ");
    return q.split(" ").every((token) => haystack.includes(token));
  });
}

export async function listVisibleExercises(
  supabase: SupabaseClient<Database>
): Promise<ExerciseRow[]> {
  const { data, error } = await supabase
    .from("exercises")
    .select("*")
    .order("name_es", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

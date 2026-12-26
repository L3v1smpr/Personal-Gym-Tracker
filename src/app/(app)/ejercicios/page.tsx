import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { formatSupabaseDbErrorEs } from "@/lib/supabase/auth-errors";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { getExerciseMediaProvider } from "@/services/media";
import type { ExerciseRow } from "@/types/database";
import { DatabaseErrorBanner } from "@/components/layout/database-error-banner";
import { ExerciseCatalog } from "@/components/exercises/exercise-catalog";

export const metadata = {
  title: "Biblioteca de ejercicios",
};

function extractErrorLike(err: unknown) {
  if (typeof err === "object" && err !== null) {
    const rec = err as Record<string, unknown>;
    return {
      code: typeof rec.code === "string" ? rec.code : null,
      message: typeof rec.message === "string" ? rec.message : null,
      status: typeof rec.status === "number" ? rec.status : null,
    };
  }
  return { message: err instanceof Error ? err.message : String(err) };
}

export default async function ExercisesPage() {
  const { user, supabase, dbError } = await requireAuthenticatedContext();

  let exercises: ExerciseRow[] = [];
  let loadError: string | null = null;
  try {
    exercises = await listVisibleExercises(supabase);
  } catch (err) {
    loadError = formatSupabaseDbErrorEs(
      extractErrorLike(err),
      "No se pudo cargar el catálogo de ejercicios."
    );
  }

  const provider = getExerciseMediaProvider();
  const mediaMap = exercises.length
    ? await provider.resolveBatch(
        exercises.map((ex) => ({
          id: ex.id,
          canonicalNameEn: ex.canonical_name_en,
          aliasesEn: ex.aliases_en ?? [],
          movekitExerciseId: ex.movekit_exercise_id,
        }))
      )
    : {};

  const visibleError = dbError ?? loadError;

  return (
    <div className="space-y-6">
      {visibleError ? <DatabaseErrorBanner message={visibleError} /> : null}
      <ExerciseCatalog
        initialExercises={exercises}
        initialMediaMap={mediaMap}
        userId={user.id}
      />
    </div>
  );
}

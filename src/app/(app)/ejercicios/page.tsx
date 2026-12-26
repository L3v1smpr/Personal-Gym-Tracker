import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { getExerciseMediaProvider } from "@/services/media";
import { ExerciseCatalog } from "@/components/exercises/exercise-catalog";

export const metadata = {
  title: "Biblioteca de ejercicios",
};

export default async function ExercisesPage() {
  const { user, supabase } = await requireAuthenticatedContext();
  const exercises = await listVisibleExercises(supabase);

  const provider = getExerciseMediaProvider();
  const mediaMap = await provider.resolveBatch(
    exercises.map((ex) => ({
      id: ex.id,
      canonicalNameEn: ex.canonical_name_en,
      aliasesEn: ex.aliases_en ?? [],
      movekitExerciseId: ex.movekit_exercise_id,
    }))
  );

  return (
    <ExerciseCatalog
      initialExercises={exercises}
      initialMediaMap={mediaMap}
      userId={user.id}
    />
  );
}

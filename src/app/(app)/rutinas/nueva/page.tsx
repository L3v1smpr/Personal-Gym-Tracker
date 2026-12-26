import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { RoutineEditor } from "@/components/routines/routine-editor";

export const metadata = {
  title: "Nueva rutina",
};

export default async function NewRoutinePage() {
  const { user, profile, supabase } = await requireAuthenticatedContext();
  const exercises = await listVisibleExercises(supabase);

  return (
    <RoutineEditor
      userId={user.id}
      allExercises={exercises}
      defaultRestSeconds={profile.default_rest_seconds}
    />
  );
}

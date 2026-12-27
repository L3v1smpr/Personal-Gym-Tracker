import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { listUserPrograms } from "@/services/workouts/programs";
import { RoutineEditor } from "@/components/routines/routine-editor";

export const metadata = {
  title: "Nueva rutina",
};

export default async function NewRoutinePage() {
  const { user, profile, supabase } = await requireAuthenticatedContext();
  const [exercises, programsRes] = await Promise.all([
    listVisibleExercises(supabase),
    listUserPrograms(supabase, user.id),
  ]);

  return (
    <RoutineEditor
      userId={user.id}
      allExercises={exercises}
      programs={programsRes.programs}
      defaultRestSeconds={profile.default_rest_seconds}
    />
  );
}

import { notFound } from "next/navigation";
import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { getActiveSessionById } from "@/services/workouts/sessions";
import { getExerciseMediaProvider } from "@/services/media";
import { ActiveWorkoutClient } from "@/components/workout/active-workout-client";

export const metadata = {
  title: "Entrenamiento activo",
};

export default async function ActiveWorkoutPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const { user, profile, supabase } = await requireAuthenticatedContext();

  const [session, allExercises] = await Promise.all([
    getActiveSessionById(supabase, sessionId),
    listVisibleExercises(supabase),
  ]);

  if (!session || session.user_id !== user.id) {
    notFound();
  }

  const provider = getExerciseMediaProvider();
  const uniqueExercises = Array.from(
    new Map(session.exercises.map((se) => [se.exercise.id, se.exercise])).values()
  );
  const mediaMap = uniqueExercises.length
    ? await provider.resolveBatch(
        uniqueExercises.map((ex) => ({
          id: ex.id,
          canonicalNameEn: ex.canonical_name_en,
          aliasesEn: ex.aliases_en ?? [],
          movekitExerciseId: ex.movekit_exercise_id,
        }))
      )
    : {};

  return (
    <ActiveWorkoutClient
      initialSession={session}
      allExercises={allExercises}
      initialMediaMap={mediaMap}
      unit={profile.preferred_unit}
      defaultRestSeconds={profile.default_rest_seconds}
      fallbackBodyweightKg={profile.bodyweight_kg}
    />
  );
}

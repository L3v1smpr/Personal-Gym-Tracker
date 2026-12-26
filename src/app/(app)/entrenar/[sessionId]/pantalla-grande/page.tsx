import { notFound } from "next/navigation";
import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { getActiveSessionById } from "@/services/workouts/sessions";
import { getExerciseMediaProvider } from "@/services/media";
import { WorkoutPlayerTv } from "@/components/workout/workout-player-tv";

export const metadata = {
  title: "Modo Pantalla Grande",
};

export default async function BigScreenWorkoutPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const { user, profile, supabase } = await requireAuthenticatedContext();
  const session = await getActiveSessionById(supabase, sessionId);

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
    <WorkoutPlayerTv
      initialSession={session}
      initialMediaMap={mediaMap}
      unit={profile.preferred_unit}
      defaultRestSeconds={profile.default_rest_seconds}
      fallbackBodyweightKg={profile.bodyweight_kg}
    />
  );
}

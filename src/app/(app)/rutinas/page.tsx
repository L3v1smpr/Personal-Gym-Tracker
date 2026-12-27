import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { formatSupabaseDbErrorEs } from "@/lib/supabase/auth-errors";
import { listVisibleExercises } from "@/services/workouts/exercises";
import { listUserTemplates } from "@/services/workouts/templates";
import { listUserPrograms } from "@/services/workouts/programs";
import { toLocalIsoDate } from "@/lib/training/programs";
import type { ExerciseRow } from "@/types/database";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "@/types/workout";
import { DatabaseErrorBanner } from "@/components/layout/database-error-banner";
import { RoutineList } from "@/components/routines/routine-list";

export const metadata = {
  title: "Rutinas y Planificación",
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

export default async function RoutinesPage() {
  const { user, profile, supabase, dbError } = await requireAuthenticatedContext();

  let templates: WorkoutTemplateWithExercises[] = [];
  let exercises: ExerciseRow[] = [];
  let programs: TrainingProgramWithPhases[] = [];
  let migrationPending = false;
  let loadError: string | null = null;

  try {
    const [tplList, exList, progRes] = await Promise.all([
      listUserTemplates(supabase, user.id),
      listVisibleExercises(supabase),
      listUserPrograms(supabase, user.id),
    ]);
    templates = tplList;
    exercises = exList;
    programs = progRes.programs;
    migrationPending = progRes.migrationPending;
  } catch (err) {
    loadError = formatSupabaseDbErrorEs(
      extractErrorLike(err),
      "No se pudieron cargar tus rutinas."
    );
  }

  const visibleError = dbError ?? loadError;
  const todayIso = toLocalIsoDate(new Date());

  return (
    <div className="space-y-6">
      {visibleError ? <DatabaseErrorBanner message={visibleError} /> : null}
      <RoutineList
        initialTemplates={templates}
        allExercises={exercises}
        initialPrograms={programs}
        migrationPending={migrationPending}
        todayIso={todayIso}
        userId={user.id}
        bodyweightKg={profile.bodyweight_kg}
      />
    </div>
  );
}

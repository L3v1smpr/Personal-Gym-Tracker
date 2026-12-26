import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { formatSupabaseDbErrorEs } from "@/lib/supabase/auth-errors";
import { listUserTemplates } from "@/services/workouts/templates";
import type { WorkoutTemplateWithExercises } from "@/types/workout";
import { DatabaseErrorBanner } from "@/components/layout/database-error-banner";
import { RoutineList } from "@/components/routines/routine-list";

export const metadata = {
  title: "Rutinas",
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
  let loadError: string | null = null;
  try {
    templates = await listUserTemplates(supabase, user.id);
  } catch (err) {
    loadError = formatSupabaseDbErrorEs(
      extractErrorLike(err),
      "No se pudieron cargar tus rutinas."
    );
  }

  const visibleError = dbError ?? loadError;

  return (
    <div className="space-y-6">
      {visibleError ? <DatabaseErrorBanner message={visibleError} /> : null}
      <RoutineList
        initialTemplates={templates}
        userId={user.id}
        bodyweightKg={profile.bodyweight_kg}
      />
    </div>
  );
}

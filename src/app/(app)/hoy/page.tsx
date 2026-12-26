import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { formatSupabaseDbErrorEs } from "@/lib/supabase/auth-errors";
import { listUserTemplates } from "@/services/workouts/templates";
import { listRecentSessionSummaries } from "@/services/workouts/sessions";
import {
  calculateWeeklyStreak,
  getIsoWeekStartMs,
} from "@/lib/training/metrics";
import type { SessionSummaryItem, WorkoutTemplateWithExercises } from "@/types/workout";
import { DatabaseErrorBanner } from "@/components/layout/database-error-banner";
import { QuickStartHub } from "@/components/workout/quick-start-hub";

export const metadata = {
  title: "Hoy",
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

export default async function TodayPage() {
  const { user, profile, supabase, dbError } = await requireAuthenticatedContext();

  let templates: WorkoutTemplateWithExercises[] = [];
  let recentAll: SessionSummaryItem[] = [];
  let loadError: string | null = null;

  try {
    [templates, recentAll] = await Promise.all([
      listUserTemplates(supabase, user.id),
      listRecentSessionSummaries(supabase, user.id, 30),
    ]);
  } catch (err) {
    loadError = formatSupabaseDbErrorEs(
      extractErrorLike(err),
      "No se pudieron cargar tus datos de entrenamiento."
    );
  }

  const activeSession =
    recentAll.find((s) => s.status === "in_progress") ?? null;
  const completed = recentAll.filter((s) => s.status === "completed");

  const currentWeekStart = getIsoWeekStartMs(new Date());
  const weekCompleted = completed.filter(
    (s) => getIsoWeekStartMs(new Date(s.started_at)) === currentWeekStart
  );
  const weekSetsCount = weekCompleted.reduce((acc, s) => acc + s.total_sets, 0);
  const weeklyStreak = calculateWeeklyStreak(completed.map((s) => s.started_at));

  const visibleError = dbError ?? loadError;

  return (
    <div className="space-y-6">
      {visibleError ? <DatabaseErrorBanner message={visibleError} /> : null}
      <QuickStartHub
        userId={user.id}
        displayName={profile.display_name}
        unit={profile.preferred_unit}
        bodyweightKg={profile.bodyweight_kg}
        activeSession={activeSession}
        templates={templates}
        recentSessions={completed.slice(0, 6)}
        weekSessionsCount={weekCompleted.length}
        weeklyStreak={weeklyStreak}
        weekSetsCount={weekSetsCount}
      />
    </div>
  );
}

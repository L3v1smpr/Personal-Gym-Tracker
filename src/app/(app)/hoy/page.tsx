import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { listUserTemplates } from "@/services/workouts/templates";
import { listRecentSessionSummaries } from "@/services/workouts/sessions";
import {
  calculateWeeklyStreak,
  getIsoWeekStartMs,
} from "@/lib/training/metrics";
import { QuickStartHub } from "@/components/workout/quick-start-hub";

export const metadata = {
  title: "Hoy",
};

export default async function TodayPage() {
  const { user, profile, supabase } = await requireAuthenticatedContext();

  const [templates, recentAll] = await Promise.all([
    listUserTemplates(supabase, user.id),
    listRecentSessionSummaries(supabase, user.id, 30),
  ]);

  const activeSession =
    recentAll.find((s) => s.status === "in_progress") ?? null;
  const completed = recentAll.filter((s) => s.status === "completed");

  const currentWeekStart = getIsoWeekStartMs(new Date());
  const weekCompleted = completed.filter(
    (s) => getIsoWeekStartMs(new Date(s.started_at)) === currentWeekStart
  );
  const weekSetsCount = weekCompleted.reduce((acc, s) => acc + s.total_sets, 0);
  const weeklyStreak = calculateWeeklyStreak(completed.map((s) => s.started_at));

  return (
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
  );
}

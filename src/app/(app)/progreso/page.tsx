import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import {
  loadUserAnalyticsData,
  type AnalyticsRangeKey,
} from "@/services/workouts/analytics";
import { AnalyticsDashboard } from "@/components/analytics/analytics-dashboard";

export const metadata = {
  title: "Progreso y analítica",
};

const VALID_RANGES = new Set<AnalyticsRangeKey>(["7d", "30d", "90d", "all"]);

export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ rango?: string }>;
}) {
  const { rango } = await searchParams;
  const activeRange: AnalyticsRangeKey =
    rango && VALID_RANGES.has(rango as AnalyticsRangeKey)
      ? (rango as AnalyticsRangeKey)
      : "30d";

  const { user, profile, supabase } = await requireAuthenticatedContext();
  const data = await loadUserAnalyticsData(
    supabase,
    user.id,
    profile.preferred_unit,
    profile.bodyweight_kg,
    activeRange
  );

  return (
    <AnalyticsDashboard
      data={data}
      unit={profile.preferred_unit}
      activeRange={activeRange}
    />
  );
}

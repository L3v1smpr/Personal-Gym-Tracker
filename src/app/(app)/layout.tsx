import { requireAuthenticatedContext } from "@/lib/supabase/auth-context";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, supabase } = await requireAuthenticatedContext();

  const { data: activeSession } = await supabase
    .from("workout_sessions")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <AppShell
      displayName={profile.display_name}
      activeSessionId={activeSession?.id ?? null}
    >
      {children}
    </AppShell>
  );
}

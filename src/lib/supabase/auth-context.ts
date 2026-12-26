import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export async function requireAuthenticatedContext(): Promise<{
  user: { id: string; email: string | null };
  profile: ProfileRow;
  supabase: Awaited<ReturnType<typeof createClient>>;
}> {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let profile: ProfileRow | null = existingProfile;

  if (!profile) {
    const defaultName =
      (typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : null) ||
      user.email?.split("@")[0] ||
      "Atleta";

    const { data: inserted } = await supabase
      .from("profiles")
      .insert({ id: user.id, display_name: defaultName })
      .select("*")
      .single();

    profile = inserted;
  }

  if (!profile) {
    profile = {
      id: user.id,
      display_name: user.email?.split("@")[0] ?? "Atleta",
      bodyweight_kg: null,
      preferred_unit: "kg",
      default_rest_seconds: 90,
      theme: "dark",
      onboarding_completed: false,
      plan_tier: "free",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  return {
    user: { id: user.id, email: user.email ?? null },
    profile,
    supabase,
  };
}

import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { formatSupabaseDbErrorEs } from "@/lib/supabase/auth-errors";
import type { ProfileRow } from "@/types/database";

export async function requireAuthenticatedContext(): Promise<{
  user: { id: string; email: string | null };
  profile: ProfileRow;
  supabase: Awaited<ReturnType<typeof createClient>>;
  dbError: string | null;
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

  const { data: existingProfile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let profile: ProfileRow | null = existingProfile;
  let dbError: string | null = profileError
    ? formatSupabaseDbErrorEs(profileError, "No se pudo leer tu perfil en Supabase.")
    : null;

  if (!profile && !profileError) {
    const defaultName =
      (typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : null) || "Atleta";

    const { data: inserted, error: insertError } = await supabase
      .from("profiles")
      .insert({ id: user.id, display_name: defaultName })
      .select("*")
      .single();

    if (insertError) {
      dbError = formatSupabaseDbErrorEs(
        insertError,
        "No se pudo crear tu perfil en Supabase."
      );
    }

    profile = inserted;
  }

  if (!profile) {
    profile = {
      id: user.id,
      display_name: "Atleta",
      bodyweight_kg: null,
      preferred_unit: "kg",
      default_rest_seconds: 90,
      theme: "dark",
      onboarding_completed: false,
      plan_tier: "free",
      privacy_policy_version: null,
      privacy_consent_at: null,
      health_data_consent: false,
      health_data_consent_at: null,
      data_processing_blocked: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  return {
    user: { id: user.id, email: user.email ?? null },
    profile,
    supabase,
    dbError,
  };
}

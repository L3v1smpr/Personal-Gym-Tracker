import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getServerEnv, getSupabasePublicEnv, isSupabaseConfigured } from "@/lib/env";

export function createAdminClient() {
  if (!isSupabaseConfigured()) return null;
  const { serviceRoleKey } = getServerEnv();
  if (!serviceRoleKey) return null;
  const { url } = getSupabasePublicEnv();

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

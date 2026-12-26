export interface SupabasePublicEnv {
  url: string;
  anonKey: string;
}

export function normalizeSupabaseUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/(rest|auth|storage|realtime)\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

export function isSupabaseConfigured(): boolean {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return Boolean(
    url &&
      anonKey &&
      /^https?:\/\//.test(url) &&
      !url.includes("tu-proyecto.supabase.co") &&
      !anonKey.includes("tu-clave-anon")
  );
}

export function getSupabasePublicEnv(): SupabasePublicEnv {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  if (!url || !anonKey) {
    throw new Error(
      "Supabase no está configurado. Define NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local."
    );
  }
  return { url, anonKey };
}

export function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export function getServerEnv() {
  return {
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null,
    movekitApiKey: process.env.MOVEKIT_API_KEY?.trim() || null,
    movekitApiBaseUrl: (
      process.env.MOVEKIT_API_BASE_URL?.trim() || "https://api.movekit.com/v1"
    ).replace(/\/$/, ""),
    movekitCdnBaseUrl: process.env.MOVEKIT_CDN_BASE_URL?.trim()
      ? process.env.MOVEKIT_CDN_BASE_URL.trim().replace(/\/$/, "")
      : null,
  };
}

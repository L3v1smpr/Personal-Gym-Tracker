export interface AuthErrorLike {
  message?: string | null;
  code?: string | null;
  status?: number | null;
}

export function formatSupabaseAuthErrorEs(
  error: AuthErrorLike,
  context: "signup" | "login" = "signup"
): string {
  const msg = (error.message ?? "").trim();
  const lower = msg.toLowerCase();
  const code = (error.code ?? "").trim().toLowerCase();
  const status = error.status ?? undefined;

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    lower.includes("already registered") ||
    lower.includes("already been registered")
  ) {
    return "Este correo ya está registrado. Inicia sesión para continuar.";
  }

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    status === 429 ||
    lower.includes("rate limit")
  ) {
    return "Se alcanzó el límite de envíos de correo de Supabase (plan gratuito). En Supabase ve a Authentication → Providers → Email y desactiva «Confirm email», o espera unos minutos.";
  }

  if (
    code === "email_not_sent" ||
    lower.includes("error sending confirmation") ||
    lower.includes("confirmation mail") ||
    lower.includes("sending email")
  ) {
    return "Supabase no pudo enviar el correo de confirmación. En Supabase ve a Authentication → Providers → Email y desactiva «Confirm email» (o configura un servidor SMTP).";
  }

  if (
    lower.includes("database error saving new user") ||
    lower.includes("database error") ||
    code === "unexpected_failure"
  ) {
    return "Error de base de datos al crear tu perfil. Verifica en Supabase SQL Editor que ejecutaste las migraciones 001, 002 y 003 (y vuelve a ejecutar la migración 003 actualizada).";
  }

  if (
    code === "email_address_invalid" ||
    (lower.includes("email address") && lower.includes("invalid")) ||
    lower.includes("unable to validate email")
  ) {
    return "Supabase rechazó esa dirección de correo. Usa un correo electrónico real y válido (evita dominios de prueba).";
  }

  if (
    code === "signup_disabled" ||
    code === "email_provider_disabled" ||
    lower.includes("signups not allowed") ||
    lower.includes("email logins are disabled")
  ) {
    return "El registro por correo está desactivado en tu proyecto Supabase (revisa Authentication → Providers → Email y activa «Enable Email provider» y «Allow new users to sign up»).";
  }

  if (
    code === "weak_password" ||
    lower.includes("password should be") ||
    lower.includes("weak password")
  ) {
    return "La contraseña no cumple los requisitos mínimos de seguridad configurados en Supabase (usa al menos 6 caracteres combinando letras y números).";
  }

  if (
    status === 401 ||
    lower.includes("invalid api key") ||
    lower.includes("no api key") ||
    lower.includes("apikey")
  ) {
    return "La clave pública de Supabase (NEXT_PUBLIC_SUPABASE_ANON_KEY) no es válida. Verifícala en Vercel → Settings → Environment Variables y ejecuta un Redeploy.";
  }

  if (
    code === "invalid_credentials" ||
    lower.includes("invalid login credentials")
  ) {
    return "Correo o contraseña incorrectos.";
  }

  if (
    code === "email_not_confirmed" ||
    lower.includes("email not confirmed")
  ) {
    return "Debes confirmar tu correo electrónico antes de iniciar sesión (o desactivar «Confirm email» en Supabase).";
  }

  if (
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("load failed")
  ) {
    return "No se pudo conectar con Supabase. Verifica tu conexión y que NEXT_PUBLIC_SUPABASE_URL sea correcta en Vercel.";
  }

  const detail = [error.code?.trim(), msg].filter(Boolean).join(": ");
  if (detail) {
    return context === "signup"
      ? `No se pudo crear la cuenta (${detail}).`
      : `No se pudo iniciar sesión (${detail}).`;
  }

  return context === "signup"
    ? "No se pudo crear la cuenta. Inténtalo de nuevo."
    : "No se pudo iniciar sesión. Verifica tus credenciales.";
}

export function isSupabaseSchemaMissingError(
  error: AuthErrorLike | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? "").trim().toUpperCase();
  const lower = (error.message ?? "").trim().toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    code === "42703" ||
    code === "PGRST204" ||
    lower.includes("does not exist") ||
    lower.includes("schema cache") ||
    lower.includes("could not find the table") ||
    lower.includes("could not find the")
  );
}

export function formatSupabaseDbErrorEs(
  error: AuthErrorLike | null | undefined,
  fallback = "No se pudo consultar la base de datos de Supabase."
): string {
  const code = (error?.code ?? "").trim();
  const message = (error?.message ?? "").trim();
  const lower = message.toLowerCase();
  const detail = [code, message].filter(Boolean).join(": ");

  if (isSupabaseSchemaMissingError(error)) {
    const base =
      "Faltan tablas o columnas en tu base de datos de Supabase. Ejecuta en orden las 3 migraciones SQL (001, 002 y 003) en Supabase → SQL Editor y recarga la página.";
    return detail ? `${base} (${detail})` : base;
  }

  if (
    code === "42501" ||
    lower.includes("permission denied") ||
    lower.includes("row-level security")
  ) {
    const base =
      "Permiso denegado en Supabase (RLS o GRANT). Ejecuta las migraciones SQL 001 y 003 actualizadas en Supabase → SQL Editor.";
    return detail ? `${base} (${detail})` : base;
  }

  return detail ? `${fallback} (${detail})` : fallback;
}

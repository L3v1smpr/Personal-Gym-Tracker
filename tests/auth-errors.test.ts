import test from "node:test";
import assert from "node:assert/strict";
import {
  formatSupabaseAuthErrorEs,
  formatSupabaseDbErrorEs,
  isSupabaseSchemaMissingError,
} from "../src/lib/supabase/auth-errors";
import { normalizeSupabaseUrl } from "../src/lib/env";

test("mapea usuario ya existente por mensaje y por código", () => {
  assert.equal(
    formatSupabaseAuthErrorEs({ message: "User already registered" }, "signup"),
    "Este correo ya está registrado. Inicia sesión para continuar."
  );
  assert.equal(
    formatSupabaseAuthErrorEs({ code: "user_already_exists" }, "signup"),
    "Este correo ya está registrado. Inicia sesión para continuar."
  );
  assert.equal(
    formatSupabaseAuthErrorEs({ code: "email_exists" }, "signup"),
    "Este correo ya está registrado. Inicia sesión para continuar."
  );
});

test("mapea límite de correos (rate limit) por status 429 y código", () => {
  const expected =
    "Se alcanzó el límite de envíos de correo de Supabase (plan gratuito). En Supabase ve a Authentication → Providers → Email y desactiva «Confirm email», o espera unos minutos.";
  assert.equal(
    formatSupabaseAuthErrorEs({ status: 429, message: "Too many requests" }, "signup"),
    expected
  );
  assert.equal(
    formatSupabaseAuthErrorEs(
      { code: "over_email_send_rate_limit", message: "email rate limit exceeded" },
      "signup"
    ),
    expected
  );
});

test("mapea error SMTP al enviar correo de confirmación", () => {
  const msg = formatSupabaseAuthErrorEs(
    { message: "Error sending confirmation email" },
    "signup"
  );
  assert.match(msg, /correo de confirmación/i);
  assert.match(msg, /Confirm email/);
});

test("mapea error de base de datos / trigger al guardar usuario", () => {
  const msg = formatSupabaseAuthErrorEs(
    { message: "Database error saving new user" },
    "signup"
  );
  assert.match(msg, /base de datos/i);
  assert.match(msg, /001, 002 y 003/);
});

test("mapea correo inválido, registro desactivado y contraseña débil", () => {
  assert.match(
    formatSupabaseAuthErrorEs(
      { code: "email_address_invalid", message: "Email address is invalid" },
      "signup"
    ),
    /rechazó esa dirección/i
  );
  assert.match(
    formatSupabaseAuthErrorEs(
      { code: "signup_disabled", message: "Signups not allowed for this instance" },
      "signup"
    ),
    /desactivado/i
  );
  assert.match(
    formatSupabaseAuthErrorEs(
      { code: "weak_password", message: "Password should be at least 6 characters" },
      "signup"
    ),
    /requisitos mínimos/i
  );
});

test("mapea API key inválida (401)", () => {
  const msg = formatSupabaseAuthErrorEs(
    { status: 401, message: "Invalid API key" },
    "signup"
  );
  assert.match(msg, /NEXT_PUBLIC_SUPABASE_ANON_KEY/);
});

test("mapea errores de login y correo no confirmado", () => {
  assert.equal(
    formatSupabaseAuthErrorEs(
      { code: "invalid_credentials", message: "Invalid login credentials" },
      "login"
    ),
    "Correo o contraseña incorrectos."
  );
  assert.match(
    formatSupabaseAuthErrorEs(
      { code: "email_not_confirmed", message: "Email not confirmed" },
      "login"
    ),
    /confirmar tu correo/i
  );
});

test("mapea error de red Failed to fetch", () => {
  assert.match(
    formatSupabaseAuthErrorEs({ message: "Failed to fetch" }, "signup"),
    /NEXT_PUBLIC_SUPABASE_URL/
  );
});

test("fallback preserva el código y mensaje real sin ocultarlo", () => {
  assert.equal(
    formatSupabaseAuthErrorEs(
      { code: "custom_code", message: "Detalle específico del servidor" },
      "signup"
    ),
    "No se pudo crear la cuenta (custom_code: Detalle específico del servidor)."
  );
  assert.equal(
    formatSupabaseAuthErrorEs({ message: "Fallo raro" }, "login"),
    "No se pudo iniciar sesión (Fallo raro)."
  );
  assert.equal(
    formatSupabaseAuthErrorEs({}, "signup"),
    "No se pudo crear la cuenta. Inténtalo de nuevo."
  );
  assert.equal(
    formatSupabaseAuthErrorEs({}, "login"),
    "No se pudo iniciar sesión. Verifica tus credenciales."
  );
});

test("isSupabaseSchemaMissingError detecta tablas y columnas faltantes", () => {
  assert.equal(isSupabaseSchemaMissingError({ code: "PGRST205" }), true);
  assert.equal(isSupabaseSchemaMissingError({ code: "42P01" }), true);
  assert.equal(isSupabaseSchemaMissingError({ code: "42703" }), true);
  assert.equal(isSupabaseSchemaMissingError({ code: "PGRST204" }), true);
  assert.equal(
    isSupabaseSchemaMissingError({
      message: "Could not find the table 'public.profiles' in the schema cache",
    }),
    true
  );
  assert.equal(
    isSupabaseSchemaMissingError({ message: 'relation "public.exercises" does not exist' }),
    true
  );
  assert.equal(
    isSupabaseSchemaMissingError({ code: "42501", message: "permission denied" }),
    false
  );
  assert.equal(isSupabaseSchemaMissingError(null), false);
});

test("formatSupabaseDbErrorEs traduce errores de esquema, permisos y fallback", () => {
  const schemaMsg = formatSupabaseDbErrorEs({
    code: "PGRST205",
    message: "Could not find the table 'public.profiles' in the schema cache",
  });
  assert.match(schemaMsg, /Faltan tablas o columnas/i);
  assert.match(schemaMsg, /001, 002 y 003/);
  assert.match(schemaMsg, /PGRST205/);

  const relationMsg = formatSupabaseDbErrorEs({
    code: "42P01",
    message: 'relation "public.workout_templates" does not exist',
  });
  assert.match(relationMsg, /42P01/);

  const permMsg = formatSupabaseDbErrorEs({
    code: "42501",
    message: "permission denied for table profiles",
  });
  assert.match(permMsg, /Permiso denegado/i);
  assert.match(permMsg, /42501/);

  assert.equal(
    formatSupabaseDbErrorEs(
      { code: "08006", message: "connection failure" },
      "No se pudo leer tu perfil."
    ),
    "No se pudo leer tu perfil. (08006: connection failure)"
  );
  assert.equal(
    formatSupabaseDbErrorEs(null, "Error genérico."),
    "Error genérico."
  );
});

test("normalizeSupabaseUrl elimina sufijos /rest/v1, /auth/v1 y barras finales", () => {
  assert.equal(
    normalizeSupabaseUrl("https://ejemplo.supabase.co/rest/v1/"),
    "https://ejemplo.supabase.co"
  );
  assert.equal(
    normalizeSupabaseUrl("  https://ejemplo.supabase.co/auth/v1  "),
    "https://ejemplo.supabase.co"
  );
  assert.equal(
    normalizeSupabaseUrl("https://ejemplo.supabase.co/storage/v1/"),
    "https://ejemplo.supabase.co"
  );
  assert.equal(
    normalizeSupabaseUrl("https://ejemplo.supabase.co/realtime/v1"),
    "https://ejemplo.supabase.co"
  );
  assert.equal(
    normalizeSupabaseUrl("https://ejemplo.supabase.co///"),
    "https://ejemplo.supabase.co"
  );
  assert.equal(
    normalizeSupabaseUrl("https://ejemplo.supabase.co"),
    "https://ejemplo.supabase.co"
  );
});

"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Lock, Mail, User } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { formatSupabaseAuthErrorEs } from "@/lib/supabase/auth-errors";
import {
  PRIVACY_LAW_REFERENCE,
  PRIVACY_POLICY_VERSION,
} from "@/lib/privacy/constants";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SupabaseSetupBanner } from "@/components/layout/supabase-setup-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Tu nombre o alias debe tener al menos 2 caracteres.")
    .max(60, "El nombre o alias es demasiado largo."),
  email: z.string().email("Introduce un correo electrónico válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres."),
  acceptedPrivacy: z.literal(true, {
    message: "Debes aceptar la Política de Privacidad para crear tu cuenta.",
  }),
  acceptedHealthMetrics: z.boolean(),
});

export function RegisterForm({ supabaseReady }: { supabaseReady: boolean }) {
  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  // Sin casillas premarcadas conforme a la Ley N° 21.719 (acción afirmativa expresa)
  const [acceptedPrivacy, setAcceptedPrivacy] = React.useState(false);
  const [acceptedHealthMetrics, setAcceptedHealthMetrics] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const parsed = registerSchema.safeParse({
      displayName,
      email,
      password,
      acceptedPrivacy,
      acceptedHealthMetrics,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.");
      return;
    }

    setLoading(true);
    try {
      const nowIso = new Date().toISOString();
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email.trim(),
        password: parsed.data.password,
        options: {
          data: {
            display_name: parsed.data.displayName,
            privacy_policy_version: PRIVACY_POLICY_VERSION,
            privacy_consent_at: nowIso,
            health_data_consent: parsed.data.acceptedHealthMetrics,
            health_data_consent_at: parsed.data.acceptedHealthMetrics ? nowIso : null,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (signUpError) {
        setError(formatSupabaseAuthErrorEs(signUpError, "signup"));
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setError("Este correo ya está registrado. Inicia sesión para continuar.");
        return;
      }

      if (data.session) {
        // Recarga completa para enviar cookies de sesión frescas y evitar carrera con proxy.ts
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/onboarding");
      } else {
        setSuccessMsg(
          "Te enviamos un correo de confirmación. Ábrelo para activar tu cuenta y completar tu perfil."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? formatSupabaseAuthErrorEs({ message: err.message }, "signup")
          : "Error de red al crear tu cuenta."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link href="/" aria-label="Volver al inicio">
            <BrandLogo />
          </Link>
        </div>

        {!supabaseReady ? <SupabaseSetupBanner /> : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Crear cuenta</CardTitle>
            <CardDescription>
              Empieza a registrar tu fuerza, calistenia y progresión desde hoy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {successMsg ? (
              <div className="space-y-3 rounded-xl border border-success/40 bg-success-soft p-4 text-sm text-success">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>{successMsg}</p>
                </div>
                <Button variant="secondary" size="sm" asChild>
                  <Link href="/login">Ir a iniciar sesión</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Nombre visible o alias</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
                    <Input
                      id="reg-name"
                      type="text"
                      placeholder="Tu nombre o alias"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      disabled={!supabaseReady || loading}
                      className="pl-10"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-text-muted">
                    Puedes usar un seudónimo o alias; no exigimos tu nombre legal.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-email">Correo electrónico</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
                    <Input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="atleta@ejemplo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={!supabaseReady || loading}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-password">Contraseña</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
                    <Input
                      id="reg-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={!supabaseReady || loading}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                {/* Consentimientos separados y sin premarcar — Ley N° 21.719 (Chile) */}
                <div className="space-y-3 rounded-xl border border-border bg-surface-elevated p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    Privacidad y consentimiento ({PRIVACY_LAW_REFERENCE})
                  </p>

                  <label className="flex items-start gap-2.5 text-xs text-text-secondary leading-relaxed cursor-pointer">
                    <input
                      id="reg-privacy"
                      type="checkbox"
                      checked={acceptedPrivacy}
                      onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                      disabled={!supabaseReady || loading}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-[#C6F135]"
                      required
                    />
                    <span>
                      He leído y acepto la{" "}
                      <Link
                        href="/privacidad"
                        target="_blank"
                        className="font-semibold text-accent hover:underline"
                      >
                        Política de Privacidad
                      </Link>{" "}
                      y autorizo el tratamiento de mi cuenta y registros deportivos
                      exclusivamente para operar la aplicación.{" "}
                      <strong className="text-text-primary">(Obligatorio)</strong>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-text-secondary leading-relaxed cursor-pointer">
                    <input
                      id="reg-health"
                      type="checkbox"
                      checked={acceptedHealthMetrics}
                      onChange={(e) => setAcceptedHealthMetrics(e.target.checked)}
                      disabled={!supabaseReady || loading}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-[#C6F135]"
                    />
                    <span>
                      Autorizo expresamente almacenar y analizar métricas físicas y de
                      bienestar opcionales (peso corporal, energía, fatiga, agujetas y
                      sueño) con resguardo reforzado (Arts. 12 y 16). Puedes revocarlo o
                      borrarlas en cualquier momento desde Perfil.{" "}
                      <span className="text-text-muted">(Opcional)</span>
                    </span>
                  </label>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
                  >
                    {error}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={!supabaseReady || loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creando cuenta...
                    </>
                  ) : (
                    "Crear cuenta"
                  )}
                </Button>
              </form>
            )}

            <p className="pt-2 text-center text-sm text-text-secondary">
              ¿Ya tienes cuenta?{" "}
              <Link href="/login" className="font-semibold text-accent hover:underline">
                Inicia sesión
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

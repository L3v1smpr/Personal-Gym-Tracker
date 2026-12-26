"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Mail, Lock } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { getAppUrl } from "@/lib/env";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SupabaseSetupBanner } from "@/components/layout/supabase-setup-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().email("Introduce un correo electrónico válido."),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
});

export function LoginForm({ supabaseReady }: { supabaseReady: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/hoy";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(
    searchParams.get("error") === "callback"
      ? "No pudimos completar el inicio de sesión. Intenta nuevamente."
      : null
  );
  const [loading, setLoading] = React.useState(false);
  const [oauthLoading, setOauthLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los campos.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email.trim(),
        password: parsed.data.password,
      });
      if (authError) {
        setError(
          authError.message.includes("Invalid login credentials")
            ? "Correo o contraseña incorrectos."
            : authError.message.includes("Email not confirmed")
              ? "Confirma tu correo electrónico antes de iniciar sesión."
              : "No se pudo iniciar sesión. Verifica tus credenciales."
        );
        return;
      }
      router.push(nextPath.startsWith("/") ? nextPath : "/hoy");
      router.refresh();
    } catch {
      setError("Error de conexión al iniciar sesión. Revisa tu red.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setOauthLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin || getAppUrl()}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) {
        setError("El inicio con Google no está habilitado todavía en tu proyecto Supabase.");
      }
    } catch {
      setError("No pudimos abrir el acceso con Google.");
    } finally {
      setOauthLoading(false);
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
            <CardTitle className="text-xl">Iniciar sesión</CardTitle>
            <CardDescription>
              Accede a tus rutinas, progreso e historial de entrenamiento.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Correo electrónico</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
                  <Input
                    id="login-email"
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
                <Label htmlFor="login-password">Contraseña</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!supabaseReady || loading}
                    className="pl-10"
                    required
                  />
                </div>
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
                    Ingresando...
                  </>
                ) : (
                  "Entrar"
                )}
              </Button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-surface px-2 text-text-muted">O continúa con</span>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              className="w-full"
              disabled={!supabaseReady || oauthLoading}
              onClick={handleGoogleLogin}
            >
              {oauthLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.8 12.23c0-.7-.06-1.4-.18-2.06H12v3.9h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.48Z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 22c2.75 0 5.06-.9 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22Z"
                  />
                  <path
                    fill="currentColor"
                    d="M6.28 13.75A6 6 0 0 1 6 12c0-.61.1-1.2.28-1.75V7.61H2.87A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.39l3.21-2.64Z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.74 2 12 2a10 10 0 0 0-9.13 5.61l3.41 2.64C7.09 7.84 9.34 6.04 12 6.04Z"
                  />
                </svg>
              )}
              Continuar con Google
            </Button>

            <p className="pt-2 text-center text-sm text-text-secondary">
              ¿Aún no tienes cuenta?{" "}
              <Link
                href="/registro"
                className="font-semibold text-accent hover:underline"
              >
                Regístrate aquí
              </Link>
            </p>
            <p className="text-center text-xs text-text-muted">
              <Link href="/privacidad" className="hover:text-text-secondary hover:underline">
                Política de Privacidad y derechos de datos (Ley N° 21.719)
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

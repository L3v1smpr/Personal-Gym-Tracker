"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Lock, Mail, User } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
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
    .min(2, "Tu nombre debe tener al menos 2 caracteres.")
    .max(60, "El nombre es demasiado largo."),
  email: z.string().email("Introduce un correo electrónico válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres."),
});

export function RegisterForm({ supabaseReady }: { supabaseReady: boolean }) {
  const router = useRouter();
  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const parsed = registerSchema.safeParse({ displayName, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos ingresados.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email.trim(),
        password: parsed.data.password,
        options: {
          data: {
            display_name: parsed.data.displayName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (signUpError) {
        setError(
          signUpError.message.includes("already registered")
            ? "Este correo ya está registrado. Inicia sesión para continuar."
            : "No se pudo crear la cuenta. Inténtalo de nuevo."
        );
        return;
      }

      if (data.session) {
        router.push("/onboarding");
        router.refresh();
      } else {
        setSuccessMsg(
          "Te enviamos un correo de confirmación. Ábrelo para activar tu cuenta y completar tu perfil."
        );
      }
    } catch {
      setError("Error de red al crear tu cuenta.");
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
                  <Label htmlFor="reg-name">Nombre visible</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
                    <Input
                      id="reg-name"
                      type="text"
                      placeholder="Ej. Elvis Peña"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      disabled={!supabaseReady || loading}
                      className="pl-10"
                      required
                    />
                  </div>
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

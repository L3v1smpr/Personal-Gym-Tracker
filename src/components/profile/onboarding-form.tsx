"use client";

import * as React from "react";
import { Loader2, Moon, Sun } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { formatSupabaseDbErrorEs } from "@/lib/supabase/auth-errors";
import type { ProfileRow, ThemePreference, UnitPreference } from "@/types/database";
import { createStarterTemplates } from "@/services/workouts/starter-templates";
import { useTheme } from "@/components/layout/theme-provider";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";

const onboardingSchema = z.object({
  display_name: z.string().trim().min(2, "Ingresa tu nombre."),
  bodyweight_kg: z
    .number()
    .min(20, "Peso corporal mínimo: 20 kg.")
    .max(400, "Peso corporal máximo: 400 kg.")
    .nullable(),
  preferred_unit: z.enum(["kg", "lb"]),
  default_rest_seconds: z
    .number()
    .int()
    .min(15, "Descanso mínimo: 15 s.")
    .max(600, "Descanso máximo: 600 s."),
  theme: z.enum(["dark", "light"]),
});

export function OnboardingForm({ profile }: { profile: ProfileRow }) {
  const { setTheme } = useTheme();
  const { toast } = useToast();

  const [displayName, setDisplayName] = React.useState(profile.display_name || "");
  const [bodyweight, setBodyweight] = React.useState(
    profile.bodyweight_kg ? String(profile.bodyweight_kg) : ""
  );
  const [unit, setUnit] = React.useState<UnitPreference>(profile.preferred_unit);
  const [restSeconds, setRestSeconds] = React.useState(
    String(profile.default_rest_seconds || 90)
  );
  const [selectedTheme, setSelectedTheme] = React.useState<ThemePreference>(
    profile.theme
  );
  const [seedRoutines, setSeedRoutines] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedWeight = bodyweight.trim() ? Number(bodyweight.replace(",", ".")) : null;
    const parsedRest = Number(restSeconds);

    const parsed = onboardingSchema.safeParse({
      display_name: displayName,
      bodyweight_kg: parsedWeight !== null && Number.isNaN(parsedWeight) ? -1 : parsedWeight,
      preferred_unit: unit,
      default_rest_seconds: Number.isNaN(parsedRest) ? 0 : parsedRest,
      theme: selectedTheme,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los valores.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
          id: profile.id,
          display_name: parsed.data.display_name,
          bodyweight_kg: parsed.data.bodyweight_kg,
          preferred_unit: parsed.data.preferred_unit,
          default_rest_seconds: parsed.data.default_rest_seconds,
          theme: parsed.data.theme,
          onboarding_completed: true,
        });

      if (updateError) {
        setError(formatSupabaseDbErrorEs(updateError, "No se pudo guardar tu perfil."));
        return;
      }

      setTheme(parsed.data.theme);

      if (seedRoutines) {
        const { count } = await supabase
          .from("workout_templates")
          .select("id", { count: "exact", head: true })
          .eq("user_id", profile.id);

        if (!count || count === 0) {
          await createStarterTemplates(supabase, profile.id).catch(() => undefined);
        }
      }

      toast({
        title: "Perfil configurado",
        description: "Todo listo para empezar tu primer entrenamiento.",
        variant: "success",
      });
      // Recarga completa para refrescar el contexto de perfil en el layout protegido
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/hoy");
    } catch (err) {
      setError(
        formatSupabaseDbErrorEs(
          { message: err instanceof Error ? err.message : "" },
          "Ocurrió un error al completar tu configuración."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Configura tu entrenamiento</CardTitle>
            <CardDescription>
              Estos datos se usan para calcular carga real en calistenia, descansos
              automáticos y reportes PDF.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="onb-name">Nombre del atleta</Label>
                <Input
                  id="onb-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Tu nombre"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="onb-bw">Peso corporal actual (kg)</Label>
                  <Input
                    id="onb-bw"
                    type="number"
                    step="0.1"
                    min="20"
                    max="400"
                    inputMode="decimal"
                    placeholder="Ej. 75.5"
                    value={bodyweight}
                    onChange={(e) => setBodyweight(e.target.value)}
                    className="tabular-nums"
                  />
                  <p className="text-xs text-text-muted">
                    Usado en calistenia libre y lastrada.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="onb-rest">Descanso por defecto (seg)</Label>
                  <Input
                    id="onb-rest"
                    type="number"
                    min="15"
                    max="600"
                    inputMode="numeric"
                    value={restSeconds}
                    onChange={(e) => setRestSeconds(e.target.value)}
                    className="tabular-nums"
                    required
                  />
                  <div className="flex gap-1.5">
                    {[60, 90, 120, 180].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setRestSeconds(String(sec))}
                        className={`rounded-lg border px-2 py-1 text-xs tabular-nums cursor-pointer ${
                          Number(restSeconds) === sec
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-surface-elevated text-text-secondary"
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Unidad preferida</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["kg", "lb"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setUnit(option)}
                        className={`min-h-11 rounded-xl border text-sm font-semibold uppercase transition-colors cursor-pointer ${
                          unit === option
                            ? "border-accent bg-accent text-accent-fg"
                            : "border-border-strong bg-surface-elevated text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Apariencia</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTheme("dark");
                        setTheme("dark");
                      }}
                      className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        selectedTheme === "dark"
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border-strong bg-surface-elevated text-text-secondary"
                      }`}
                    >
                      <Moon className="h-4 w-4" />
                      Oscuro
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTheme("light");
                        setTheme("light");
                      }}
                      className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        selectedTheme === "light"
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border-strong bg-surface-elevated text-text-secondary"
                      }`}
                    >
                      <Sun className="h-4 w-4" />
                      Claro
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface-elevated p-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-text-primary">
                    Crear 4 rutinas iniciales
                  </p>
                  <p className="text-xs text-text-secondary">
                    Empuje, Tirón, Pierna y Calistenia con animaciones 3D listas.
                  </p>
                </div>
                <Switch
                  checked={seedRoutines}
                  onCheckedChange={setSeedRoutines}
                  aria-label="Crear rutinas iniciales"
                />
              </div>

              {error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
                >
                  {error}
                </div>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  "Guardar y empezar"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Moon, Sun, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  PrivacyConsentLogRow,
  ProfileRow,
  ThemePreference,
  UnitPreference,
} from "@/types/database";
import { useTheme } from "@/components/layout/theme-provider";
import { PrivacyRightsCard } from "@/components/profile/privacy-rights-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

export function ProfileSettingsForm({
  profile,
  email,
  consentLogs = [],
}: {
  profile: ProfileRow;
  email: string | null;
  consentLogs?: PrivacyConsentLogRow[];
}) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { toast } = useToast();

  const [displayName, setDisplayName] = React.useState(profile.display_name);
  const [bodyweight, setBodyweight] = React.useState(
    profile.bodyweight_kg ? String(profile.bodyweight_kg) : ""
  );
  const [unit, setUnit] = React.useState<UnitPreference>(profile.preferred_unit);
  const [restSeconds, setRestSeconds] = React.useState(String(profile.default_rest_seconds));
  const [selectedTheme, setSelectedTheme] = React.useState<ThemePreference>(profile.theme);
  const [saving, setSaving] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const bw = bodyweight.trim() ? Number(bodyweight.replace(",", ".")) : null;
      const rest = Math.max(15, Math.min(600, Math.round(Number(restSeconds) || 90)));

      if (bw !== null && (Number.isNaN(bw) || bw < 20 || bw > 400)) {
        toast({
          title: "Peso corporal inválido",
          description: "Ingresa un valor entre 20 y 400 kg.",
          variant: "error",
        });
        return;
      }

      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: displayName.trim() || "Atleta",
          bodyweight_kg: bw,
          preferred_unit: unit,
          default_rest_seconds: rest,
          theme: selectedTheme,
          onboarding_completed: true,
        })
        .eq("id", profile.id);

      if (error) {
        toast({
          title: "Error al guardar",
          description: "No pudimos actualizar tu perfil en Supabase.",
          variant: "error",
        });
        return;
      }

      setTheme(selectedTheme);
      toast({
        title: "Cambios guardados",
        description: "Tus preferencias se actualizaron correctamente.",
        variant: "success",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleClearPwaCache = async () => {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      toast({
        title: "Caché multimedia liberada",
        description: "Los clips 3D volverán a cachearse la próxima vez que los abras.",
        variant: "success",
      });
    } catch {
      toast({
        title: "No se pudo limpiar la caché",
        variant: "error",
      });
    }
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Perfil y ajustes
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {email ?? "Cuenta personal"} · Plan{" "}
            <span className="capitalize">{profile.plan_tier}</span>
          </p>
        </div>
        <Badge variant="accent">Multiusuario RLS</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del atleta</CardTitle>
          <CardDescription>
            Preferencias utilizadas en el registro activo, calistenia y reportes PDF.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="prof-name">Nombre visible</Label>
              <Input
                id="prof-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="prof-bw">Peso corporal (kg)</Label>
                <Input
                  id="prof-bw"
                  type="number"
                  step="0.1"
                  min="20"
                  max="400"
                  inputMode="decimal"
                  value={bodyweight}
                  onChange={(e) => setBodyweight(e.target.value)}
                  className="tabular-nums"
                  placeholder="Ej. 78.0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prof-rest">Descanso por defecto (s)</Label>
                <Input
                  id="prof-rest"
                  type="number"
                  min="15"
                  max="600"
                  inputMode="numeric"
                  value={restSeconds}
                  onChange={(e) => setRestSeconds(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Unidad de peso</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(["kg", "lb"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setUnit(option)}
                      className={`min-h-11 rounded-xl border text-sm font-semibold uppercase cursor-pointer ${
                        unit === option
                          ? "border-accent bg-accent text-accent-fg"
                          : "border-border-strong bg-surface-elevated text-text-secondary"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Tema visual</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTheme("dark");
                      setTheme("dark");
                    }}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold cursor-pointer ${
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
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold cursor-pointer ${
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

            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Guardar ajustes"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <PrivacyRightsCard profile={profile} initialLogs={consentLogs} />

      <Card>
        <CardHeader>
          <CardTitle>Almacenamiento offline y sesión</CardTitle>
          <CardDescription>
            Gestiona la caché local de animaciones 3D y tu sesión activa.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={handleClearPwaCache}>
            <Trash2 className="h-4 w-4" />
            Limpiar caché de medios
          </Button>
          <Button variant="danger" onClick={handleSignOut} disabled={loggingOut}>
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

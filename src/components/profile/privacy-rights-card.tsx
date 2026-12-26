"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { PrivacyConsentLogRow, ProfileRow } from "@/types/database";
import {
  CONSENT_TYPE_LABELS,
  PRIVACY_LAW_REFERENCE,
  PRIVACY_POLICY_VERSION,
} from "@/lib/privacy/constants";
import { formatDateTimeEs } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";

async function clearLocalBrowserData() {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("fuerzalog")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignorado
  }
  try {
    if ("indexedDB" in window) {
      window.indexedDB.deleteDatabase("fuerzalog-offline");
    }
  } catch {
    // Ignorado
  }
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    // Ignorado
  }
}

export function PrivacyRightsCard({
  profile,
  initialLogs,
}: {
  profile: ProfileRow;
  initialLogs: PrivacyConsentLogRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [healthConsent, setHealthConsent] = React.useState(
    Boolean(profile.health_data_consent)
  );
  const [processingBlocked, setProcessingBlocked] = React.useState(
    Boolean(profile.data_processing_blocked)
  );
  const [logs, setLogs] = React.useState<PrivacyConsentLogRow[]>(initialLogs);
  const [updatingConsent, setUpdatingConsent] = React.useState(false);
  const [updatingBlock, setUpdatingBlock] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  const [revokeOpen, setRevokeOpen] = React.useState(false);
  const [wipeMetrics, setWipeMetrics] = React.useState(true);

  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [confirmWord, setConfirmWord] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  const updateHealthConsent = async (granted: boolean, wipe = false) => {
    setUpdatingConsent(true);
    try {
      const res = await fetch("/api/privacy/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_health_consent",
          granted,
          wipeHealthMetrics: wipe,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "No se pudo actualizar el consentimiento",
          description: json?.error ?? "Inténtalo nuevamente.",
          variant: "error",
        });
        return;
      }
      setHealthConsent(granted);
      if (json.log) {
        setLogs((prev) => [json.log as PrivacyConsentLogRow, ...prev]);
      }
      toast({
        title: granted
          ? "Consentimiento registrado"
          : wipe
            ? "Consentimiento revocado y métricas eliminadas"
            : "Consentimiento revocado",
        variant: "success",
      });
      setRevokeOpen(false);
      router.refresh();
    } catch {
      toast({ title: "Error de conexión", variant: "error" });
    } finally {
      setUpdatingConsent(false);
    }
  };

  const handleHealthToggle = (checked: boolean) => {
    if (checked) {
      void updateHealthConsent(true, false);
    } else {
      setRevokeOpen(true);
    }
  };

  const handleBlockToggle = async (blocked: boolean) => {
    setUpdatingBlock(true);
    try {
      const res = await fetch("/api/privacy/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_processing_block",
          blocked,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "No se pudo cambiar el estado de bloqueo",
          description: json?.error ?? "Inténtalo nuevamente.",
          variant: "error",
        });
        return;
      }
      setProcessingBlocked(blocked);
      if (json.log) {
        setLogs((prev) => [json.log as PrivacyConsentLogRow, ...prev]);
      }
      toast({
        title: blocked
          ? "Bloqueo temporal activado"
          : "Bloqueo temporal levantado",
        variant: "success",
      });
      router.refresh();
    } catch {
      toast({ title: "Error de conexión", variant: "error" });
    } finally {
      setUpdatingBlock(false);
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/privacy/export", { method: "GET" });
      if (!res.ok) {
        toast({
          title: "No se pudo exportar tus datos",
          variant: "error",
        });
        return;
      }
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") ?? "";
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? "fuerzalog-mis-datos.json";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast({
        title: "Copia JSON descargada",
        description: "Derechos de Acceso y Portabilidad ejercidos correctamente.",
        variant: "success",
      });
    } catch {
      toast({ title: "Error al descargar tus datos", variant: "error" });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmWord.trim().toUpperCase() !== "ELIMINAR") return;
    setDeleting(true);
    try {
      const res = await fetch("/api/privacy/account", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "No se pudo eliminar la cuenta",
          description: json?.error ?? "Inténtalo nuevamente.",
          variant: "error",
        });
        return;
      }
      await clearLocalBrowserData();
      toast({
        title: "Cuenta y datos eliminados",
        description:
          json?.message ?? "Tu información fue suprimida definitivamente.",
        variant: "success",
      });
      setDeleteOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      toast({ title: "Error de conexión", variant: "error" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              Privacidad y derechos sobre tus datos
            </CardTitle>
            <CardDescription>
              Ejerce tus derechos ARCOP + Bloqueo conforme a la{" "}
              {PRIVACY_LAW_REFERENCE}.
            </CardDescription>
          </div>
          <Badge variant="outline">
            Política {profile.privacy_policy_version ?? PRIVACY_POLICY_VERSION}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Consentimiento separado para métricas físicas/bienestar */}
        <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-surface-elevated p-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-text-primary">
              Métricas físicas y de bienestar
            </p>
            <p className="text-xs text-text-secondary leading-relaxed">
              Consentimiento expreso separado (Arts. 12 y 16) para peso corporal,
              energía, fatiga, agujetas y calidad de sueño.
            </p>
          </div>
          <Switch
            checked={healthConsent}
            onCheckedChange={handleHealthToggle}
            disabled={updatingConsent}
            aria-label="Consentimiento de métricas físicas y de bienestar"
          />
        </div>

        {/* Derecho de Oposición / Bloqueo temporal */}
        <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-surface-elevated p-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-text-primary">
              Bloqueo temporal del tratamiento
            </p>
            <p className="text-xs text-text-secondary leading-relaxed">
              Suspende el uso analítico de tus datos mientras conservas el acceso para
              revisión o descarga (Derecho de Oposición y Bloqueo).
            </p>
          </div>
          <Switch
            checked={processingBlocked}
            onCheckedChange={handleBlockToggle}
            disabled={updatingBlock}
            aria-label="Bloqueo temporal del tratamiento"
          />
        </div>

        {/* Acceso / Portabilidad y Política pública */}
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={handleExportJson} disabled={exporting}>
            {exporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparando JSON...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Descargar mis datos (JSON)
              </>
            )}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/privacidad">
              Ver Política de Privacidad
              <ExternalLink className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Historial de consentimientos */}
        {logs.length > 0 ? (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Evidencia de consentimientos recientes
            </p>
            <ul className="space-y-1.5 text-xs">
              {logs.slice(0, 5).map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-elevated/60 px-3 py-2"
                >
                  <span className="text-text-secondary">
                    {CONSENT_TYPE_LABELS[log.consent_type] ?? log.consent_type} ·{" "}
                    <strong className="text-text-primary">
                      {log.consent_type === "processing_block"
                        ? log.granted
                          ? "Activado"
                          : "Levantado"
                        : log.granted
                          ? "Otorgado"
                          : "Revocado"}
                    </strong>
                  </span>
                  <span className="text-text-muted tabular-nums">
                    {formatDateTimeEs(log.recorded_at)} · v{log.policy_version}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Derecho de Cancelación / Supresión total */}
        <div className="rounded-xl border border-danger/30 bg-danger-soft/50 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-text-primary">
                Derecho de Cancelación / Supresión
              </p>
              <p className="text-xs text-text-secondary leading-relaxed">
                Elimina permanentemente tu cuenta, perfil, rutinas, sesiones, series,
                ejercicios propios y borradores locales de este dispositivo. Esta acción
                no se puede deshacer.
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            onClick={() => {
              setConfirmWord("");
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Eliminar mi cuenta y todos mis datos
          </Button>
        </div>
      </CardContent>

      {/* Diálogo para revocar consentimiento de métricas */}
      <Dialog open={revokeOpen} onOpenChange={setRevokeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revocar consentimiento de métricas</DialogTitle>
            <DialogDescription>
              Puedes detener futuros usos o también borrar los valores históricos de peso
              corporal y sensaciones almacenados.
            </DialogDescription>
          </DialogHeader>
          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-elevated p-3.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={wipeMetrics}
              onChange={(e) => setWipeMetrics(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#C6F135]"
            />
            <span className="text-text-secondary">
              Eliminar también mi peso corporal, energía, fatiga, agujetas y sueño
              registrados anteriormente.
            </span>
          </label>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setRevokeOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={updatingConsent}
              onClick={() => void updateHealthConsent(false, wipeMetrics)}
            >
              {updatingConsent ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Confirmar revocación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo de confirmación de eliminación total */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar eliminación definitiva</DialogTitle>
            <DialogDescription>
              Para ejercer tu derecho de supresión total, escribe{" "}
              <strong className="text-text-primary">ELIMINAR</strong> abajo. Se borrarán
              tu cuenta y todos tus entrenamientos de forma irreversible.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="del-confirm">Confirmación</Label>
            <Input
              id="del-confirm"
              value={confirmWord}
              onChange={(e) => setConfirmWord(e.target.value)}
              placeholder="ELIMINAR"
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={deleting || confirmWord.trim().toUpperCase() !== "ELIMINAR"}
              onClick={() => void handleDeleteAccount()}
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Eliminando...
                </>
              ) : (
                "Eliminar definitivamente"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

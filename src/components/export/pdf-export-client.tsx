"use client";

import * as React from "react";
import { CalendarRange, FileDown, Loader2, RefreshCw } from "lucide-react";
import type { ExerciseModality } from "@/types/database";
import type { WorkoutReportData } from "@/lib/pdf/types";
import { MODALITY_LABELS } from "@/lib/training/constants";
import { kgToUnit } from "@/lib/training/metrics";
import { formatElapsedMinutes, formatNumberEs, getIsoDateString } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";

function getPresetRange(days: number): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (days - 1));
  return {
    startDate: getIsoDateString(start),
    endDate: getIsoDateString(end),
  };
}

export function PdfExportClient() {
  const { toast } = useToast();
  const initialRange = React.useMemo(() => getPresetRange(30), []);

  const [startDate, setStartDate] = React.useState(initialRange.startDate);
  const [endDate, setEndDate] = React.useState(initialRange.endDate);
  const [modality, setModality] = React.useState<ExerciseModality | "all">("all");
  const [includeWarmups, setIncludeWarmups] = React.useState(false);
  const [includeNotes, setIncludeNotes] = React.useState(true);

  const [loadingPreview, setLoadingPreview] = React.useState(false);
  const [generatingPdf, setGeneratingPdf] = React.useState(false);
  const [previewData, setPreviewData] = React.useState<WorkoutReportData | null>(null);

  const fetchReportData = React.useCallback(async (): Promise<WorkoutReportData | null> => {
    setLoadingPreview(true);
    try {
      const response = await fetch("/api/reports/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate,
          endDate,
          modality,
          includeWarmups,
          includeNotes,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        toast({
          title: "No se pudo cargar el reporte",
          description: json?.error ?? "Revisa el rango de fechas.",
          variant: "error",
        });
        return null;
      }
      const data = json as WorkoutReportData;
      setPreviewData(data);
      return data;
    } catch {
      toast({
        title: "Error de conexión",
        description: "No se pudo consultar el resumen de entrenamientos.",
        variant: "error",
      });
      return null;
    } finally {
      setLoadingPreview(false);
    }
  }, [startDate, endDate, modality, includeWarmups, includeNotes, toast]);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/reports/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: initialRange.startDate,
        endDate: initialRange.endDate,
        modality: "all",
        includeWarmups: false,
        includeNotes: true,
      }),
    })
      .then((res) => (res.ok ? (res.json() as Promise<WorkoutReportData>) : null))
      .then((data) => {
        if (!cancelled && data) setPreviewData(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [initialRange.startDate, initialRange.endDate]);

  const applyPreset = (days: number) => {
    const range = getPresetRange(days);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  };

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      const data = (await fetchReportData()) ?? previewData;
      if (!data) return;

      // Import dinámico cliente para evitar bugs de reconciliador React 19 SSR en Next.js 16
      const [{ pdf }, { WorkoutReportDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/lib/pdf/workout-report-document"),
      ]);

      const blob = await pdf(<WorkoutReportDocument data={data} />).toBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `FuerzaLog_${data.startDate}_${data.endDate}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      toast({
        title: "Reporte PDF descargado",
        description: `Archivo generado para ${data.startDate} al ${data.endDate}.`,
        variant: "success",
      });
    } catch {
      toast({
        title: "Error al generar PDF",
        description: "Inténtalo nuevamente en unos segundos.",
        variant: "error",
      });
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Exportar reporte PDF
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Genera un documento editorial vectorial 100% en español con resumen ejecutivo,
          récords del período y bitácora detallada sesión por sesión.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-accent" />
            Rango de fechas y filtros
          </CardTitle>
          <CardDescription>
            Usa un atajo rápido o selecciona un intervalo personalizado.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Últimos 7 días", days: 7 },
              { label: "Últimos 30 días", days: 30 },
              { label: "Últimos 90 días", days: 90 },
            ].map((preset) => (
              <Button
                key={preset.days}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => applyPreset(preset.days)}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="rep-start">Desde</Label>
              <Input
                id="rep-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rep-end">Hasta</Label>
              <Input
                id="rep-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-2">
              <Label>Modalidad</Label>
              <Select
                value={modality}
                onValueChange={(v) => setModality(v as ExerciseModality | "all")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las modalidades</SelectItem>
                  {Object.entries(MODALITY_LABELS).map(([k, label]) => (
                    <SelectItem key={k} value={k}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated p-3.5 text-sm cursor-pointer">
              <div>
                <p className="font-semibold text-text-primary">
                  Incluir series de calentamiento
                </p>
                <p className="text-xs text-text-secondary">
                  Aparecerán en la bitácora detallada sin alterar el volumen efectivo.
                </p>
              </div>
              <Switch
                checked={includeWarmups}
                onCheckedChange={setIncludeWarmups}
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated p-3.5 text-sm cursor-pointer">
              <div>
                <p className="font-semibold text-text-primary">
                  Incluir notas y sensaciones
                </p>
                <p className="text-xs text-text-secondary">
                  Añade comentarios libres por sesión y ejercicio.
                </p>
              </div>
              <Switch checked={includeNotes} onCheckedChange={setIncludeNotes} />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              onClick={handleDownloadPdf}
              disabled={generatingPdf || loadingPreview}
            >
              {generatingPdf ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generando PDF...
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4" />
                  Generar y descargar PDF
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void fetchReportData()}
              disabled={loadingPreview}
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingPreview ? "animate-spin" : ""}`}
              />
              Actualizar vista previa
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Vista previa del resumen */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Vista previa del resumen</CardTitle>
              <CardDescription>
                {previewData
                  ? `${previewData.startDate} al ${previewData.endDate} · ${previewData.filtersSummary}`
                  : "Calculando métricas del período..."}
              </CardDescription>
            </div>
            {previewData ? (
              <Badge variant="accent">
                {previewData.milestones.filter((m) => m.isPr).length} PRs
              </Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingPreview && !previewData ? (
            <div className="h-28 animate-pulse rounded-xl bg-surface-elevated" />
          ) : previewData ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface-elevated p-3.5">
                  <p className="text-xs text-text-muted">Sesiones</p>
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {previewData.summary.totalSessions}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated p-3.5">
                  <p className="text-xs text-text-muted">Tiempo total</p>
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {formatElapsedMinutes(previewData.summary.totalMinutes)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated p-3.5">
                  <p className="text-xs text-text-muted">Volumen</p>
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {formatNumberEs(
                      Math.round(
                        kgToUnit(previewData.summary.totalVolumeKg, previewData.unit)
                      )
                    )}{" "}
                    {previewData.unit}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-elevated p-3.5">
                  <p className="text-xs text-text-muted">Series efectivas</p>
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {previewData.summary.effectiveSets}
                  </p>
                </div>
              </div>

              {previewData.sessions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-text-muted">
                  No se encontraron entrenamientos completados en este rango de fechas.
                </p>
              ) : (
                <p className="text-xs text-text-secondary">
                  Se incluirán{" "}
                  <strong className="text-text-primary tabular-nums">
                    {previewData.sessions.length}
                  </strong>{" "}
                  sesiones y{" "}
                  <strong className="text-text-primary tabular-nums">
                    {previewData.milestones.length}
                  </strong>{" "}
                  hitos en el PDF final.
                </p>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

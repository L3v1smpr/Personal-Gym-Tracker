"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Award,
  Clock,
  Dumbbell,
  Flame,
  Gauge,
} from "lucide-react";
import type { UnitPreference } from "@/types/database";
import type { AnalyticsDashboardData } from "@/types/workout";
import type { AnalyticsRangeKey } from "@/services/workouts/analytics";
import {
  formatRirLabel,
  formatWeight,
  kgToUnit,
} from "@/lib/training/metrics";
import { formatElapsedMinutes, formatShortDateEs } from "@/lib/utils";
import { ProgressionChart } from "@/components/analytics/progression-chart";
import { MuscleVolumeChart } from "@/components/analytics/muscle-volume-chart";
import { RirFatigueChart } from "@/components/analytics/rir-fatigue-chart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const RANGE_OPTIONS: { key: AnalyticsRangeKey; label: string }[] = [
  { key: "7d", label: "7 días" },
  { key: "30d", label: "30 días" },
  { key: "90d", label: "90 días" },
  { key: "all", label: "Todo" },
];

export function AnalyticsDashboard({
  data,
  unit,
  activeRange,
}: {
  data: AnalyticsDashboardData;
  unit: UnitPreference;
  activeRange: AnalyticsRangeKey;
}) {
  const router = useRouter();
  const volumeDisplay = Math.round(kgToUnit(data.kpis.totalVolumeKg, unit));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Progreso y analítica
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Sobrecarga progresiva, volumen semanal y recuperación.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-surface p-1">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => router.push(`/progreso?rango=${opt.key}`)}
              className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                activeRange === opt.key
                  ? "bg-accent text-accent-fg"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Dumbbell className="h-3.5 w-3.5 text-accent" />
            Sesiones
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {data.kpis.totalSessions}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Flame className="h-3.5 w-3.5 text-accent" />
            Racha semanal
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {data.kpis.weeklyStreak} sem
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Activity className="h-3.5 w-3.5 text-accent" />
            Volumen total
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {volumeDisplay.toLocaleString("es-ES")}
          </p>
          <p className="text-[11px] text-text-muted">{unit} movilizados</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Gauge className="h-3.5 w-3.5 text-accent" />
            RIR promedio
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {formatRirLabel(data.kpis.avgRir)}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Clock className="h-3.5 w-3.5 text-accent" />
            Tiempo total
          </div>
          <p className="mt-2 text-xl font-bold text-text-primary tabular-nums">
            {formatElapsedMinutes(data.kpis.totalMinutes)}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Award className="h-3.5 w-3.5 text-accent" />
            Ejercicios / PRs
          </div>
          <p className="mt-2 text-2xl font-bold text-text-primary tabular-nums">
            {data.kpis.prCount}
          </p>
        </Card>
      </div>

      {/* Gráficos principales */}
      <div className="grid gap-5 xl:grid-cols-2">
        <ProgressionChart progressions={data.exerciseProgressions} unit={unit} />
        <MuscleVolumeChart data={data.muscleVolumes} unit={unit} />
      </div>

      <RirFatigueChart data={data.rirFatigue} warning={data.overtrainingWarning} />

      {/* Tabla de Récords Personales (PRs) */}
      <Card>
        <CardHeader>
          <CardTitle>Récords personales del período</CardTitle>
          <CardDescription>
            Mejor carga, volumen por serie y 1RM estimado (Epley).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.records.length === 0 ? (
            <p className="py-6 text-center text-sm text-text-muted">
              Completa entrenamientos con series efectivas para ver tus récords aquí.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wider text-text-muted">
                    <th className="pb-3 font-medium">Ejercicio</th>
                    <th className="pb-3 font-medium">Músculo</th>
                    <th className="pb-3 text-right font-medium">Carga máx.</th>
                    <th className="pb-3 text-right font-medium">1RM est.</th>
                    <th className="pb-3 text-right font-medium">Mejor serie</th>
                    <th className="pb-3 text-right font-medium">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.records.slice(0, 15).map((pr) => (
                    <tr key={pr.exerciseId} className="hover:bg-surface-elevated/60">
                      <td className="py-3 font-semibold text-text-primary">
                        <Link
                          href={`/ejercicios/${pr.exerciseId}`}
                          className="hover:text-accent hover:underline"
                        >
                          {pr.exerciseName}
                        </Link>
                      </td>
                      <td className="py-3">
                        <Badge>{pr.primaryMuscle}</Badge>
                      </td>
                      <td className="py-3 text-right font-medium tabular-nums">
                        {formatWeight(pr.maxWeightKg, unit)}
                      </td>
                      <td className="py-3 text-right font-bold text-accent tabular-nums">
                        {pr.bestEstimated1RmKg > 0
                          ? formatWeight(pr.bestEstimated1RmKg, unit)
                          : "—"}
                      </td>
                      <td className="py-3 text-right text-text-secondary tabular-nums">
                        {pr.bestSetVolumeKg > 0
                          ? formatWeight(pr.bestSetVolumeKg, unit)
                          : `${pr.bestReps} reps`}
                      </td>
                      <td className="py-3 text-right text-xs text-text-muted tabular-nums">
                        {formatShortDateEs(pr.achievedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

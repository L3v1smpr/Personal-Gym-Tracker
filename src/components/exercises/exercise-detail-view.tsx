"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  History,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ExerciseRow, UnitPreference } from "@/types/database";
import type { ExerciseHistoryPoint, ExerciseMediaAsset } from "@/types/workout";
import {
  MODALITY_LABELS,
  TRACKING_TYPE_LABELS,
} from "@/lib/training/constants";
import {
  formatRirLabel,
  formatSetLineSpanish,
  formatWeight,
  kgToUnit,
} from "@/lib/training/metrics";
import { formatDayMonthEs, formatShortDateEs, sanitizeExternalUrl } from "@/lib/utils";
import { ExerciseMediaPlayer } from "@/components/exercises/exercise-media-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ExerciseDetailView({
  exercise,
  media,
  history,
  unit,
  bodyweightKg,
}: {
  exercise: ExerciseRow;
  media: ExerciseMediaAsset;
  history: ExerciseHistoryPoint[];
  unit: UnitPreference;
  bodyweightKg: number | null;
}) {
  const safeAnatomyUrl = sanitizeExternalUrl(exercise.anatomy_reference_url);
  const chartData = React.useMemo(
    () =>
      [...history]
        .reverse()
        .map((point) => ({
          label: formatDayMonthEs(point.date),
          estimated1Rm: Math.round(kgToUnit(point.estimated1RmKg, unit) * 10) / 10,
          bestWeight: Math.round(kgToUnit(point.bestWeightKg, unit) * 10) / 10,
          bestReps: point.bestReps,
        })),
    [history, unit]
  );

  const isLoadTracked =
    exercise.tracking_type === "weight_reps" ||
    exercise.tracking_type === "weighted_bodyweight_reps" ||
    exercise.tracking_type === "assisted_bodyweight_reps";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/ejercicios">
            <ArrowLeft className="h-4 w-4" />
            Volver al catálogo
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              {exercise.name_es}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              {exercise.canonical_name_en}
              {exercise.aliases_es?.length
                ? ` · También: ${exercise.aliases_es.join(", ")}`
                : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge variant="accent">{exercise.primary_muscle}</Badge>
              {(exercise.secondary_muscles ?? []).map((m) => (
                <Badge key={m}>{m}</Badge>
              ))}
              <Badge variant="outline">{MODALITY_LABELS[exercise.modality]}</Badge>
              <Badge>{TRACKING_TYPE_LABELS[exercise.tracking_type]}</Badge>
            </div>
          </div>

          <ExerciseMediaPlayer
            exerciseId={exercise.id}
            exerciseName={exercise.name_es}
            primaryMuscle={exercise.primary_muscle}
            secondaryMuscles={exercise.secondary_muscles ?? []}
            executionCues={exercise.execution_cues ?? []}
            anatomyReferenceUrl={exercise.anatomy_reference_url}
            media={media}
            priority
          />

          <Card>
            <CardHeader>
              <CardTitle>Ejecución técnica</CardTitle>
              <CardDescription>Equipamiento: {exercise.equipment}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {exercise.execution_cues?.length > 0 ? (
                <ol className="space-y-2.5 text-sm text-text-secondary">
                  {exercise.execution_cues.map((cue, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-soft text-xs font-bold text-accent tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{cue}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-text-muted">
                  No hay tips técnicos registrados para este ejercicio.
                </p>
              )}

              {safeAnatomyUrl ? (
                <a
                  href={safeAnatomyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-accent hover:underline"
                >
                  Abrir referencia anatómica externa
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-accent" />
                Progresión histórica
              </CardTitle>
              <CardDescription>
                {isLoadTracked
                  ? `Evolución de 1RM estimado (Epley) y carga máxima (${unit}).`
                  : "Evolución de repeticiones máximas por sesión."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {chartData.length < 1 ? (
                <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-border-strong text-center text-sm text-text-muted px-6">
                  Completa al menos una sesión con este ejercicio para ver tu gráfica de
                  progresión.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(152,162,179,0.16)"
                      />
                      <XAxis
                        dataKey="label"
                        stroke="#98a2b3"
                        fontSize={12}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#98a2b3"
                        fontSize={12}
                        tickLine={false}
                        width={44}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--surface)",
                          border: "1px solid var(--border-strong)",
                          borderRadius: 12,
                          color: "var(--text-primary)",
                          fontSize: 12,
                        }}
                      />
                      {isLoadTracked ? (
                        <>
                          <Line
                            type="monotone"
                            dataKey="estimated1Rm"
                            name={`1RM est. (${unit})`}
                            stroke="var(--accent)"
                            strokeWidth={2.5}
                            dot={{ r: 4 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="bestWeight"
                            name={`Carga máx. (${unit})`}
                            stroke="#38bdf8"
                            strokeWidth={2}
                            dot={{ r: 3 }}
                          />
                        </>
                      ) : (
                        <Line
                          type="monotone"
                          dataKey="bestReps"
                          name="Mejores reps"
                          stroke="var(--accent)"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-accent" />
                Historial reciente
              </CardTitle>
              <CardDescription>
                {history.length === 0
                  ? "Aún sin registros completados."
                  : `${history.length} sesiones registradas.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {history.length === 0 ? (
                <p className="text-sm text-text-muted">
                  Cuando registres series de este ejercicio aparecerán aquí con tu 1RM y RIR.
                </p>
              ) : (
                history.slice(0, 12).map((entry) => (
                  <div
                    key={entry.sessionId}
                    className="rounded-xl border border-border bg-surface-elevated p-3.5"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {formatShortDateEs(entry.date)}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-text-secondary tabular-nums">
                        {isLoadTracked && entry.estimated1RmKg > 0 ? (
                          <span>
                            1RM est.{" "}
                            <strong className="text-accent">
                              {formatWeight(entry.estimated1RmKg, unit)}
                            </strong>
                          </span>
                        ) : null}
                        {entry.avgRir !== null ? (
                          <span>RIR {formatRirLabel(entry.avgRir)}</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.sets.map((s) => {
                        const fmt = formatSetLineSpanish(
                          exercise.tracking_type,
                          s,
                          unit,
                          bodyweightKg
                        );
                        return (
                          <span
                            key={s.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs tabular-nums"
                          >
                            <span className="text-text-muted">S{s.set_number}</span>
                            <span className="font-semibold text-text-primary">
                              {fmt.load} × {fmt.work}
                            </span>
                            {s.rir !== null ? (
                              <span className="text-text-secondary">
                                @{formatRirLabel(s.rir)}
                              </span>
                            ) : null}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

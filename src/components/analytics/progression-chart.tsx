"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { UnitPreference } from "@/types/database";
import type { AnalyticsDashboardData } from "@/types/workout";
import { kgToUnit } from "@/lib/training/metrics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ProgressionChart({
  progressions,
  unit,
}: {
  progressions: AnalyticsDashboardData["exerciseProgressions"];
  unit: UnitPreference;
}) {
  const exerciseList = React.useMemo(
    () =>
      Object.values(progressions).sort(
        (a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name, "es")
      ),
    [progressions]
  );

  const [selectedId, setSelectedId] = React.useState(exerciseList[0]?.exerciseId ?? "");
  const current = progressions[selectedId] ?? exerciseList[0];

  const data = React.useMemo(
    () =>
      (current?.points ?? []).map((pt) => ({
        label: pt.label,
        estimated1Rm: Math.round(kgToUnit(pt.estimated1RmKg, unit) * 10) / 10,
        maxWeight: Math.round(kgToUnit(pt.maxWeightKg, unit) * 10) / 10,
      })),
    [current, unit]
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Progresión de 1RM estimado y carga</CardTitle>
          <CardDescription>
            Fórmula de Epley por sesión completada ({unit}).
          </CardDescription>
        </div>
        {exerciseList.length > 0 ? (
          <div className="w-full sm:w-64">
            <Select value={current?.exerciseId ?? ""} onValueChange={setSelectedId}>
              <SelectTrigger aria-label="Seleccionar ejercicio">
                <SelectValue placeholder="Elegir ejercicio" />
              </SelectTrigger>
              <SelectContent>
                {exerciseList.map((ex) => (
                  <SelectItem key={ex.exerciseId} value={ex.exerciseId}>
                    {ex.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-strong text-sm text-text-muted px-6 text-center">
            No hay suficientes series efectivas en este período para graficar progresión.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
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
                  width={48}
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
                  dataKey="maxWeight"
                  name={`Carga máx. (${unit})`}
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

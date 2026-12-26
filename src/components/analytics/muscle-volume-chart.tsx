"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { UnitPreference } from "@/types/database";
import type { MuscleVolumePoint } from "@/types/workout";
import { kgToUnit } from "@/lib/training/metrics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function MuscleVolumeChart({
  data,
  unit,
}: {
  data: MuscleVolumePoint[];
  unit: UnitPreference;
}) {
  const [metric, setMetric] = React.useState<"sets" | "tonnage">("sets");

  const aggregated = React.useMemo(() => {
    const map = new Map<string, { muscle: string; sets: number; tonnage: number }>();
    for (const pt of data) {
      const prev = map.get(pt.muscle) ?? {
        muscle: pt.muscle,
        sets: 0,
        tonnage: 0,
      };
      prev.sets += pt.effectiveSets;
      prev.tonnage += kgToUnit(pt.volumeKg, unit);
      map.set(pt.muscle, prev);
    }
    return Array.from(map.values())
      .map((item) => ({ ...item, tonnage: Math.round(item.tonnage) }))
      .sort((a, b) =>
        metric === "sets" ? b.sets - a.sets : b.tonnage - a.tonnage
      );
  }, [data, unit, metric]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Volumen por grupo muscular</CardTitle>
          <CardDescription>
            Distribución acumulada en el período seleccionado.
          </CardDescription>
        </div>
        <div className="inline-flex rounded-xl border border-border bg-surface-elevated p-1">
          <button
            type="button"
            onClick={() => setMetric("sets")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              metric === "sets"
                ? "bg-surface text-text-primary shadow-xs"
                : "text-text-secondary"
            }`}
          >
            Series
          </button>
          <button
            type="button"
            onClick={() => setMetric("tonnage")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              metric === "tonnage"
                ? "bg-surface text-text-primary shadow-xs"
                : "text-text-secondary"
            }`}
          >
            Tonelaje ({unit})
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {aggregated.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-strong text-sm text-text-muted px-6 text-center">
            Sin datos de volumen muscular en este rango.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aggregated}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(152,162,179,0.16)"
                />
                <XAxis
                  dataKey="muscle"
                  stroke="#98a2b3"
                  fontSize={11}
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
                <Bar
                  dataKey={metric === "sets" ? "sets" : "tonnage"}
                  name={
                    metric === "sets"
                      ? "Series efectivas"
                      : `Tonelaje (${unit})`
                  }
                  fill="var(--accent)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

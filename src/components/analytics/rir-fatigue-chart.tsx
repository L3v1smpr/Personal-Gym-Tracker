"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import type { RirFatiguePoint } from "@/types/workout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function RirFatigueChart({
  data,
  warning,
}: {
  data: RirFatiguePoint[];
  warning: string | null;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>RIR promedio vs. Fatiga y Energía</CardTitle>
        <CardDescription>
          Detecta señales de sobreentrenamiento cruzando proximidad al fallo y estado
          percibido.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {warning ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-soft p-3.5 text-sm text-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="leading-relaxed">{warning}</p>
          </div>
        ) : null}

        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-strong text-sm text-text-muted px-6 text-center">
            Registra RIR y sensaciones en tus entrenamientos para visualizar esta
            tendencia.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data}>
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
                  domain={[0, 5]}
                  stroke="#98a2b3"
                  fontSize={12}
                  tickLine={false}
                  width={36}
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
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="fatigue"
                  name="Fatiga (1-5)"
                  fill="rgba(245, 158, 11, 0.55)"
                  radius={[6, 6, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="avgRir"
                  name="RIR promedio"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="energy"
                  name="Energía (1-5)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

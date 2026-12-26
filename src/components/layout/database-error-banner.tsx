"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DatabaseErrorBanner({
  message,
  title = "Error de conexión o esquema en Supabase",
}: {
  message: string;
  title?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-danger/40 bg-danger-soft/60 p-5 text-left"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
        <div className="min-w-0 flex-1 space-y-3 text-sm">
          <p className="font-semibold text-text-primary">{title}</p>
          <p className="break-words leading-relaxed text-danger">{message}</p>
          <div className="space-y-1.5 text-xs text-text-secondary">
            <p className="font-medium text-text-primary">
              Verifica en Supabase → SQL Editor haber ejecutado en orden:
            </p>
            <ol className="list-decimal space-y-1 pl-5 font-mono text-[11px] text-text-primary">
              <li>supabase/migrations/20261226000001_initial_schema.sql</li>
              <li>supabase/migrations/20261226000002_seed_exercises.sql</li>
              <li>supabase/migrations/20261226000003_ley_21719_privacy.sql</li>
            </ol>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recargar página
          </Button>
        </div>
      </div>
    </div>
  );
}

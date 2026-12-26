"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Error en vista de la aplicación:", error);
  }, [error]);

  const rawMessage = error.message?.trim() ?? "";
  const showMessage =
    rawMessage &&
    !rawMessage.includes("omitted in production builds") &&
    !rawMessage.includes("An error occurred in the Server Components render");

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-danger/40 bg-surface p-8 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h2 className="text-xl font-bold text-text-primary">
        Algo salió mal al cargar esta vista
      </h2>
      <p className="text-sm text-text-secondary">
        Tus borradores locales de entrenamiento siguen seguros en este dispositivo. Si es
        tu primera vez iniciando la app, verifica en Supabase → SQL Editor haber
        ejecutado en orden las migraciones 001, 002 y 003.
      </p>
      {showMessage || error.digest ? (
        <div className="rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-left text-xs text-text-secondary space-y-1">
          {showMessage ? (
            <p className="break-words text-danger">{rawMessage}</p>
          ) : null}
          {error.digest ? (
            <p className="font-mono text-[11px] text-text-muted">
              Referencia: {error.digest}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button onClick={reset}>Reintentar</Button>
        <Button variant="secondary" asChild>
          <Link href="/hoy">Ir a Hoy</Link>
        </Button>
      </div>
    </div>
  );
}

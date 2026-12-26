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

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-danger/40 bg-surface p-8 text-center space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h2 className="text-xl font-bold text-text-primary">
        Algo salió mal al cargar esta vista
      </h2>
      <p className="text-sm text-text-secondary">
        Tus borradores locales de entrenamiento siguen seguros en este dispositivo.
      </p>
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button onClick={reset}>Reintentar</Button>
        <Button variant="secondary" asChild>
          <Link href="/hoy">Ir a Hoy</Link>
        </Button>
      </div>
    </div>
  );
}

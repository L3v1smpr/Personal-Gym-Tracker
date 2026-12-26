import { AlertTriangle } from "lucide-react";

export function SupabaseSetupBanner() {
  return (
    <div className="rounded-2xl border border-warning/40 bg-warning-soft p-5 text-left">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-text-primary">
            Configura Supabase para activar el inicio de sesión y la sincronización
          </p>
          <p className="text-text-secondary leading-relaxed">
            No se detectaron credenciales reales en{" "}
            <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-text-primary">
              .env.local
            </code>
            . Sigue estos pasos:
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-xs text-text-secondary">
            <li>
              Copia <code className="text-text-primary">.env.example</code> a{" "}
              <code className="text-text-primary">.env.local</code> y añade{" "}
              <code className="text-text-primary">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
              <code className="text-text-primary">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
            </li>
            <li>
              Ejecuta las migraciones SQL en{" "}
              <code className="text-text-primary">supabase/migrations/</code> dentro del
              SQL Editor de tu proyecto en Supabase.
            </li>
            <li>Reinicia el servidor de Next.js.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

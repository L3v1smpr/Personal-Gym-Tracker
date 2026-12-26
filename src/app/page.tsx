import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  BarChart3,
  FileText,
  MonitorPlay,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";

export default async function LandingPage() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/hoy");
    }
  }

  return (
    <div className="min-h-screen bg-bg text-text-primary">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <BrandLogo />
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Iniciar sesión</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/registro">Crear cuenta</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
        <section className="max-w-3xl space-y-6">
          <h1 className="text-4xl font-bold tracking-tight text-text-primary sm:text-5xl lg:text-6xl leading-[1.08]">
            Entrena con datos reales, sin perder ni una serie.
          </h1>
          <p className="max-w-2xl text-base text-text-secondary sm:text-lg leading-relaxed">
            FuerzaLog registra fuerza, calistenia libre o lastrada, isométricos y cardio
            con enfoque en sobrecarga progresiva. Incluye referencia visual 3D MoveKit,
            Modo Pantalla Grande para TV o laptop y reportes PDF en español.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button size="lg" asChild>
              <Link href="/registro">Empezar gratis</Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/login">Ya tengo cuenta</Link>
            </Button>
          </div>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Activity,
              title: "Sobrecarga progresiva visible",
              body: "Cada serie muestra tu marca anterior con carga, repeticiones y RIR real. Calcula peso corporal más lastre en calistenia y estima 1RM con Epley.",
            },
            {
              icon: MonitorPlay,
              title: "Modo Pantalla Grande",
              body: "Sigue la sesión desde TV, laptop o tablet con animaciones 3D en bucle, temporizador gigante y control completo por teclado.",
            },
            {
              icon: WifiOff,
              title: "Resiliente sin señal",
              body: "Pensado para gimnasios con baja cobertura: guarda borradores en IndexedDB y sincroniza automáticamente con Supabase al volver la red.",
            },
            {
              icon: BarChart3,
              title: "Analítica que evita estancamiento",
              body: "Visualiza progresión de 1RM, volumen semanal por grupo muscular y relación entre RIR promedio y fatiga percibida.",
            },
            {
              icon: FileText,
              title: "Reportes PDF editoriales",
              body: "Exporta tu rango de fechas con resumen ejecutivo, récords del período y bitácora detallada sesión por sesión.",
            },
            {
              icon: ShieldCheck,
              title: "Arquitectura multiusuario segura",
              body: "Construido sobre Supabase PostgreSQL con políticas Row Level Security estrictas para escalar de un atleta a miles.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-border-strong"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-surface-elevated text-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-text-primary">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm text-text-secondary leading-relaxed">
                  {item.body}
                </p>
              </article>
            );
          })}
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-6 text-xs text-text-muted sm:px-8">
        <span>FuerzaLog — Protección de datos bajo Ley N° 21.719 (Chile)</span>
        <Link href="/privacidad" className="hover:text-text-primary hover:underline">
          Política de Privacidad y Derechos ARCOP
        </Link>
      </footer>
    </div>
  );
}

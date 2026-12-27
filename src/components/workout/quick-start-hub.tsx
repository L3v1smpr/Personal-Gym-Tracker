"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Flame,
  Loader2,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { SessionType, UnitPreference } from "@/types/database";
import type { SessionSummaryItem, WorkoutTemplateWithExercises } from "@/types/workout";
import {
  startFreeSession,
  startSessionFromTemplate,
} from "@/services/workouts/sessions";
import { createStarterTemplates } from "@/services/workouts/starter-templates";
import {
  DAY_OF_WEEK_LABELS,
  SESSION_TYPE_LABELS,
  getFeelingBadgeStyle,
  getFeelingLabel,
} from "@/lib/training/constants";
import {
  formatIsoDateLongEs,
  type ComputedProgramSchedule,
} from "@/lib/training/programs";
import { formatShortDateEs } from "@/lib/utils";
import { kgToUnit } from "@/lib/training/metrics";
import { InstallBanner } from "@/components/pwa/install-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

export function QuickStartHub({
  userId,
  displayName,
  unit,
  bodyweightKg,
  activeSession,
  activeSchedule,
  templates,
  recentSessions,
  weekSessionsCount,
  weeklyStreak,
  weekSetsCount,
}: {
  userId: string;
  displayName: string;
  unit: UnitPreference;
  bodyweightKg: number | null;
  activeSession: SessionSummaryItem | null;
  activeSchedule?: ComputedProgramSchedule | null;
  templates: WorkoutTemplateWithExercises[];
  recentSessions: SessionSummaryItem[];
  weekSessionsCount: number;
  weeklyStreak: number;
  weekSetsCount: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [seeding, setSeeding] = React.useState(false);

  const handleStartTemplate = async (template: WorkoutTemplateWithExercises) => {
    setStartingId(template.id);
    try {
      const supabase = createClient();
      const sessionId = await startSessionFromTemplate(supabase, {
        userId,
        template,
        bodyweightKg,
      });
      router.push(`/entrenar/${sessionId}`);
    } catch {
      toast({
        title: "No se pudo iniciar la rutina",
        description: "Verifica tu conexión e inténtalo de nuevo.",
        variant: "error",
      });
      setStartingId(null);
    }
  };

  const handleStartFree = async (sessionType: SessionType) => {
    setStartingId(`free-${sessionType}`);
    try {
      const supabase = createClient();
      const labels: Record<SessionType, string> = {
        strength: "Sesión libre de fuerza",
        calisthenics: "Sesión libre de calistenia",
        hybrid: "Entrenamiento híbrido",
        cardio_sport: "Cardio / Deporte",
      };
      const sessionId = await startFreeSession(supabase, {
        userId,
        title: labels[sessionType],
        sessionType,
        bodyweightKg,
      });
      router.push(`/entrenar/${sessionId}`);
    } catch {
      toast({
        title: "No se pudo crear la sesión",
        variant: "error",
      });
      setStartingId(null);
    }
  };

  const handleLoadStarters = async () => {
    setSeeding(true);
    try {
      const supabase = createClient();
      await createStarterTemplates(supabase, userId);
      toast({ title: "4 rutinas iniciales creadas", variant: "success" });
      router.refresh();
    } catch {
      toast({ title: "Error al crear rutinas base", variant: "error" });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <InstallBanner />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-text-secondary">Listo para entrenar</p>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Hola, {displayName}
          </h1>
        </div>
        <Button asChild size="lg">
          <Link href="/rutinas/nueva">
            <Plus className="h-4 w-4" />
            Nueva rutina
          </Link>
        </Button>
      </div>

      {/* Recuperación rápida de sesión en curso */}
      {activeSession ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/50 bg-accent-soft/40 p-5">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              Entrenamiento en progreso
            </p>
            <h2 className="text-lg font-bold text-text-primary">
              {activeSession.title}
            </h2>
            <p className="text-xs text-text-secondary tabular-nums">
              {activeSession.exercise_count} ejercicios · {activeSession.total_sets} series
              completadas
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" asChild>
              <Link href={`/entrenar/${activeSession.id}`}>
                <Play className="h-4 w-4 fill-current" />
                Reanudar
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href={`/entrenar/${activeSession.id}/pantalla-grande`}>
                Pantalla Grande
              </Link>
            </Button>
          </div>
        </div>
      ) : null}

      {/* Ciclo activo y entrenamiento programado para hoy */}
      {activeSchedule ? (
        <Card className="border-border-strong p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">
                  {activeSchedule.cycleStatus === "upcoming"
                    ? `Inicia en ${activeSchedule.daysUntilStart} día${activeSchedule.daysUntilStart === 1 ? "" : "s"}`
                    : activeSchedule.cycleStatus === "completed"
                      ? "Ciclo completado"
                      : `Semana ${activeSchedule.currentWeekNumber} de ${activeSchedule.totalWeeks}`}
                </Badge>
                {activeSchedule.activePhase ? (
                  <Badge
                    variant="outline"
                    className={
                      activeSchedule.activePhase.phase.is_deload
                        ? "border-warning/40 bg-warning-soft text-warning"
                        : "border-info/40 bg-info-soft text-info"
                    }
                  >
                    {activeSchedule.activePhase.phase.name}
                    {activeSchedule.activePhase.phase.is_deload ? " · Descarga" : ""}
                  </Badge>
                ) : null}
              </div>
              <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
                <CalendarDays className="h-4 w-4 text-accent" />
                {activeSchedule.program.name}
              </h2>
              {activeSchedule.phaseChangeDate && activeSchedule.nextPhase ? (
                <p className="flex items-center gap-1.5 text-xs text-text-secondary tabular-nums">
                  <CalendarClock className="h-3.5 w-3.5 text-accent" />
                  Cambio a {activeSchedule.nextPhase.phase.name} el{" "}
                  {formatIsoDateLongEs(activeSchedule.phaseChangeDate)} (en{" "}
                  {activeSchedule.daysUntilPhaseChange} día
                  {activeSchedule.daysUntilPhaseChange === 1 ? "" : "s"})
                </p>
              ) : activeSchedule.cycleStatus === "upcoming" ? (
                <p className="text-xs text-text-secondary tabular-nums">
                  Fecha de inicio: {formatIsoDateLongEs(activeSchedule.cycleStartDate)}
                </p>
              ) : null}
            </div>
            <Link
              href="/rutinas"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Ver calendario
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activeSchedule.cycleStatus === "active" ? (
            activeSchedule.todayTemplates.length > 0 ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {activeSchedule.todayTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent-soft/20 p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
                        Hoy · {DAY_OF_WEEK_LABELS[activeSchedule.todayDayOfWeek]}
                      </p>
                      <p className="truncate text-sm font-semibold text-text-primary">
                        {tpl.name}
                      </p>
                      <p className="text-xs text-text-secondary tabular-nums">
                        {tpl.exercises.length} ejercicios
                        {tpl.estimated_duration_min
                          ? ` · ~${tpl.estimated_duration_min} min`
                          : ""}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleStartTemplate(tpl)}
                      disabled={startingId !== null}
                    >
                      {startingId === tpl.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                      Iniciar hoy
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-elevated/40 px-3.5 py-2.5 text-xs text-text-secondary">
                <span>
                  Hoy ({DAY_OF_WEEK_LABELS[activeSchedule.todayDayOfWeek]}) no tienes
                  rutina asignada en esta fase — Descanso o sesión libre.
                </span>
                <Link href="/rutinas" className="font-medium text-accent hover:underline">
                  Asignar
                </Link>
              </div>
            )
          ) : null}
        </Card>
      ) : null}

      {/* KPIs rápidos de la semana */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Dumbbell className="h-3.5 w-3.5 text-accent" />
            <span>Esta semana</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-text-primary tabular-nums">
            {weekSessionsCount}
          </p>
          <p className="text-[11px] text-text-muted">sesiones</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Flame className="h-3.5 w-3.5 text-accent" />
            <span>Racha</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-text-primary tabular-nums">
            {weeklyStreak}
          </p>
          <p className="text-[11px] text-text-muted">
            {weeklyStreak === 1 ? "semana" : "semanas"}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Activity className="h-3.5 w-3.5 text-accent" />
            <span>Series</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-text-primary tabular-nums">
            {weekSetsCount}
          </p>
          <p className="text-[11px] text-text-muted">efectivas</p>
        </Card>
      </div>

      {/* Inicio rápido en ≤ 2 toques: sesión libre */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">
          Inicio rápido (sesión libre)
        </h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {(Object.entries(SESSION_TYPE_LABELS) as [SessionType, string][]).map(
            ([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => handleStartFree(type)}
                disabled={startingId !== null}
                className="flex min-h-14 items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 text-left transition-colors hover:border-accent hover:bg-surface-elevated cursor-pointer disabled:opacity-50"
              >
                <span className="text-sm font-semibold text-text-primary">{label}</span>
                {startingId === `free-${type}` ? (
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                ) : (
                  <Plus className="h-4 w-4 text-accent" />
                )}
              </button>
            )
          )}
        </div>
      </section>

      {/* Plantillas de rutinas */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">Tus rutinas</h2>
          <Link
            href="/rutinas"
            className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            Ver todas
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {templates.length === 0 ? (
          <Card className="p-6 text-center space-y-3">
            <p className="text-sm text-text-secondary">
              Todavía no tienes plantillas guardadas. Crea tus rutinas o carga el pack base
              (Empuje, Tirón, Pierna y Calistenia).
            </p>
            <Button variant="secondary" onClick={handleLoadStarters} disabled={seeding}>
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Cargar 4 rutinas iniciales
            </Button>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {templates.slice(0, 4).map((tpl) => (
              <Card key={tpl.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{tpl.name}</CardTitle>
                    <Badge>{SESSION_TYPE_LABELS[tpl.session_type]}</Badge>
                  </div>
                  <CardDescription className="text-xs tabular-nums">
                    {tpl.exercises.length} ejercicios
                    {tpl.estimated_duration_min
                      ? ` · ~${tpl.estimated_duration_min} min`
                      : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full"
                    onClick={() => handleStartTemplate(tpl)}
                    disabled={startingId !== null}
                  >
                    {startingId === tpl.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Preparando...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        Empezar rutina
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Historial reciente */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">
            Sesiones recientes
          </h2>
          <Link
            href="/progreso"
            className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            Analítica completa
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {recentSessions.length === 0 ? (
          <Card className="p-6 text-center text-sm text-text-secondary">
            Aquí aparecerán tus entrenamientos completados con su volumen y sensaciones.
          </Card>
        ) : (
          <div className="space-y-2.5">
            {recentSessions.map((item) => (
              <Link
                key={item.id}
                href={`/entrenar/${item.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-text-primary">{item.title}</p>
                  <p className="mt-0.5 text-xs text-text-secondary tabular-nums">
                    {formatShortDateEs(item.started_at)} · {item.total_sets} series ·{" "}
                    {Math.round(kgToUnit(item.total_volume_kg, unit)).toLocaleString(
                      "es-ES"
                    )}{" "}
                    {unit}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {item.overall_feeling ? (
                    <Badge className={getFeelingBadgeStyle(item.overall_feeling)}>
                      {getFeelingLabel(item.overall_feeling)}
                    </Badge>
                  ) : null}
                  <ChevronRight className="h-4 w-4 text-text-muted" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

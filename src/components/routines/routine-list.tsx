"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  FileSpreadsheet,
  Layers,
  Loader2,
  Pencil,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ExerciseRow } from "@/types/database";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "@/types/workout";
import { createStarterTemplates } from "@/services/workouts/starter-templates";
import { startSessionFromTemplate } from "@/services/workouts/sessions";
import {
  DAY_OF_WEEK_LABELS,
  SESSION_TYPE_LABELS,
  SET_PROTOCOL_SHORT_LABELS,
} from "@/lib/training/constants";
import { ProgramCalendarPanel } from "@/components/routines/program-calendar-panel";
import { CsvImportDialog } from "@/components/routines/csv-import-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export function RoutineList({
  initialTemplates,
  allExercises,
  initialPrograms,
  migrationPending,
  todayIso,
  userId,
  bodyweightKg,
}: {
  initialTemplates: WorkoutTemplateWithExercises[];
  allExercises: ExerciseRow[];
  initialPrograms: TrainingProgramWithPhases[];
  migrationPending: boolean;
  todayIso: string;
  userId: string;
  bodyweightKg: number | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [seeding, setSeeding] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [programEditorOpen, setProgramEditorOpen] = React.useState(false);
  const [phaseFilter, setPhaseFilter] = React.useState<string>("all");

  const phaseLookup = React.useMemo(() => {
    const map = new Map<string, { name: string; programName: string; isDeload: boolean }>();
    for (const prog of initialPrograms) {
      for (const phase of prog.phases) {
        map.set(phase.id, {
          name: phase.name,
          programName: prog.name,
          isDeload: phase.is_deload,
        });
      }
    }
    return map;
  }, [initialPrograms]);

  const activeProgram = React.useMemo(
    () => initialPrograms.find((p) => p.is_active) ?? initialPrograms[0] ?? null,
    [initialPrograms]
  );

  const visibleTemplates = React.useMemo(() => {
    if (phaseFilter === "all") return initialTemplates;
    if (phaseFilter === "unassigned") {
      return initialTemplates.filter((tpl) => !tpl.phase_id);
    }
    return initialTemplates.filter((tpl) => tpl.phase_id === phaseFilter);
  }, [initialTemplates, phaseFilter]);

  const handleStart = async (template: WorkoutTemplateWithExercises) => {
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
        title: "No se pudo iniciar la sesión",
        description: "Verifica tu conexión e inténtalo de nuevo.",
        variant: "error",
      });
      setStartingId(null);
    }
  };

  const handleDelete = async (tpl: WorkoutTemplateWithExercises) => {
    if (!window.confirm(`¿Eliminar la rutina "${tpl.name}"?`)) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("workout_templates")
      .delete()
      .eq("id", tpl.id);
    if (error) {
      toast({ title: "No se pudo eliminar la rutina", variant: "error" });
      return;
    }
    toast({ title: "Rutina eliminada", variant: "success" });
    router.refresh();
  };

  const handleCreateStarters = async () => {
    setSeeding(true);
    try {
      const supabase = createClient();
      const count = await createStarterTemplates(supabase, userId);
      toast({
        title: `${count} rutinas creadas`,
        description: "Ya puedes empezar a entrenar o personalizarlas.",
        variant: "success",
      });
      router.refresh();
    } catch {
      toast({
        title: "No se pudieron crear las rutinas base",
        variant: "error",
      });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Rutinas y planificación
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Organiza ciclos por fases con calendario automático, importa entrenamientos
            desde CSV o diseña tus plantillas paso a paso.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            <FileSpreadsheet className="h-4 w-4 text-accent" />
            Importar CSV
          </Button>
          {!migrationPending && initialPrograms.length === 0 ? (
            <Button variant="outline" onClick={() => setProgramEditorOpen(true)}>
              <CalendarDays className="h-4 w-4" />
              Planificar ciclo
            </Button>
          ) : null}
          {initialTemplates.length === 0 ? (
            <Button variant="outline" onClick={handleCreateStarters} disabled={seeding}>
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Cargar 4 rutinas base
            </Button>
          ) : null}
          <Button asChild>
            <Link href="/rutinas/nueva">
              <Plus className="h-4 w-4" />
              Nueva rutina
            </Link>
          </Button>
        </div>
      </div>

      {/* Planificación por fases y calendario integrado */}
      <ProgramCalendarPanel
        userId={userId}
        programs={initialPrograms}
        templates={initialTemplates}
        todayIso={todayIso}
        migrationPending={migrationPending}
        editorOpen={programEditorOpen}
        onEditorOpenChange={setProgramEditorOpen}
        onStartTemplate={handleStart}
        startingId={startingId}
        onMutated={() => router.refresh()}
      />

      {/* Filtros por fase cuando hay fases configuradas */}
      {initialTemplates.length > 0 && activeProgram && activeProgram.phases.length > 0 ? (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setPhaseFilter("all")}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer",
              phaseFilter === "all"
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface text-text-secondary hover:text-text-primary"
            )}
          >
            Todas ({initialTemplates.length})
          </button>
          <button
            type="button"
            onClick={() => setPhaseFilter("unassigned")}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer",
              phaseFilter === "unassigned"
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface text-text-secondary hover:text-text-primary"
            )}
          >
            Sin fase ({initialTemplates.filter((t) => !t.phase_id).length})
          </button>
          {activeProgram.phases.map((phase) => {
            const count = initialTemplates.filter((t) => t.phase_id === phase.id).length;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => setPhaseFilter(phase.id)}
                className={cn(
                  "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer",
                  phaseFilter === phase.id
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface text-text-secondary hover:text-text-primary"
                )}
              >
                {phase.name} ({count})
              </button>
            );
          })}
        </div>
      ) : null}

      {initialTemplates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center space-y-4">
          <p className="text-base font-semibold text-text-primary">
            Aún no tienes rutinas creadas
          </p>
          <p className="mx-auto max-w-md text-sm text-text-secondary">
            Importa tu planificación en formato CSV, crea una plantilla manual o carga el
            pack inicial (Empuje, Tirón, Pierna y Calistenia).
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="h-4 w-4" />
              Importar desde CSV
            </Button>
            <Button variant="secondary" onClick={handleCreateStarters} disabled={seeding}>
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Crear rutinas iniciales
            </Button>
            <Button variant="outline" asChild>
              <Link href="/rutinas/nueva">Crear manualmente</Link>
            </Button>
          </div>
        </div>
      ) : visibleTemplates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
          No hay rutinas asignadas a este filtro.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleTemplates.map((tpl) => {
            const totalSets = tpl.exercises.reduce(
              (acc, item) => acc + item.target_sets,
              0
            );
            const phaseInfo = tpl.phase_id ? phaseLookup.get(tpl.phase_id) : null;
            const hasSpecialProtocol = tpl.exercises.some(
              (item) => item.set_protocol && item.set_protocol !== "standard"
            );

            return (
              <Card key={tpl.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        {tpl.day_of_week ? (
                          <Badge variant="accent">
                            {DAY_OF_WEEK_LABELS[tpl.day_of_week]}
                          </Badge>
                        ) : null}
                        {phaseInfo ? (
                          <Badge
                            variant="outline"
                            className={
                              phaseInfo.isDeload
                                ? "border-warning/40 text-warning"
                                : "border-info/40 text-info"
                            }
                          >
                            {phaseInfo.name}
                          </Badge>
                        ) : null}
                        {hasSpecialProtocol ? (
                          <Badge variant="outline" className="text-[10px]">
                            Protocolo avanzado
                          </Badge>
                        ) : null}
                      </div>
                      <CardTitle className="text-lg">{tpl.name}</CardTitle>
                      {tpl.description ? (
                        <CardDescription className="mt-1">
                          {tpl.description}
                        </CardDescription>
                      ) : null}
                    </div>
                    <Badge variant="outline">{SESSION_TYPE_LABELS[tpl.session_type]}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-accent" />
                      {tpl.exercises.length} ejercicios · {totalSets} series
                    </span>
                    {tpl.estimated_duration_min ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-accent" />
                        ~{tpl.estimated_duration_min} min
                      </span>
                    ) : null}
                    {tpl.warmup_notes || tpl.safety_notes ? (
                      <span className="inline-flex items-center gap-1 text-warning">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Con pauta/semáforo
                      </span>
                    ) : null}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-1.5 border-t border-border pt-3 text-sm">
                    {tpl.exercises.slice(0, 5).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-text-secondary"
                      >
                        <span className="truncate">
                          {item.superset_group ? (
                            <span className="mr-1.5 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                              {item.superset_group}
                            </span>
                          ) : null}
                          {item.exercise.name_es}
                          {item.set_protocol && item.set_protocol !== "standard" ? (
                            <span className="ml-1.5 text-[10px] font-semibold text-warning">
                              {SET_PROTOCOL_SHORT_LABELS[item.set_protocol]}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-text-muted">
                          {item.target_sets}×
                          {item.target_duration_seconds
                            ? `${item.target_duration_seconds}s`
                            : `${item.target_reps_min ?? "?"}${
                                item.target_reps_max &&
                                item.target_reps_max !== item.target_reps_min
                                  ? `-${item.target_reps_max}`
                                  : ""
                              }`}
                          {item.tempo ? ` · ${item.tempo}` : ""}
                        </span>
                      </li>
                    ))}
                    {tpl.exercises.length > 5 ? (
                      <li className="text-xs text-text-muted">
                        + {tpl.exercises.length - 5} ejercicios más
                      </li>
                    ) : null}
                  </ul>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      className="flex-1"
                      onClick={() => handleStart(tpl)}
                      disabled={startingId === tpl.id}
                    >
                      {startingId === tpl.id ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Iniciando...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          Entrenar ahora
                        </>
                      )}
                    </Button>
                    <Button size="icon" variant="secondary" asChild>
                      <Link
                        href={`/rutinas/${tpl.id}/editar`}
                        aria-label={`Editar ${tpl.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDelete(tpl)}
                      aria-label={`Eliminar ${tpl.name}`}
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CsvImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        userId={userId}
        catalog={allExercises}
        programs={initialPrograms}
        existingTemplates={initialTemplates}
        migrationPending={migrationPending}
        onImported={() => router.refresh()}
      />
    </div>
  );
}

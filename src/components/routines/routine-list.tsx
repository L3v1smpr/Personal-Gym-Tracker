"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Layers,
  Loader2,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { WorkoutTemplateWithExercises } from "@/types/workout";
import { createStarterTemplates } from "@/services/workouts/starter-templates";
import { startSessionFromTemplate } from "@/services/workouts/sessions";
import { SESSION_TYPE_LABELS } from "@/lib/training/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

export function RoutineList({
  initialTemplates,
  userId,
  bodyweightKg,
}: {
  initialTemplates: WorkoutTemplateWithExercises[];
  userId: string;
  bodyweightKg: number | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [templates, setTemplates] =
    React.useState<WorkoutTemplateWithExercises[]>(initialTemplates);
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [seeding, setSeeding] = React.useState(false);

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
    if (!window.confirm(`¿Archivar y eliminar la rutina "${tpl.name}"?`)) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("workout_templates")
      .delete()
      .eq("id", tpl.id);
    if (error) {
      toast({ title: "No se pudo eliminar la rutina", variant: "error" });
      return;
    }
    setTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
    toast({ title: "Rutina eliminada", variant: "success" });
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
            Rutinas y plantillas
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Inicia un entrenamiento en un toque o diseña tus bloques con superseries,
            RIR objetivo y descansos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {templates.length === 0 ? (
            <Button variant="secondary" onClick={handleCreateStarters} disabled={seeding}>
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

      {templates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center space-y-4">
          <p className="text-base font-semibold text-text-primary">
            Aún no tienes rutinas creadas
          </p>
          <p className="mx-auto max-w-md text-sm text-text-secondary">
            Crea tu propia plantilla desde cero o carga el pack inicial (Empuje, Tirón,
            Pierna y Calistenia) usando los ejercicios del catálogo global.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={handleCreateStarters} disabled={seeding}>
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Crear rutinas iniciales
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/rutinas/nueva">Crear manualmente</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((tpl) => {
            const totalSets = tpl.exercises.reduce((acc, item) => acc + item.target_sets, 0);
            return (
              <Card key={tpl.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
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
    </div>
  );
}

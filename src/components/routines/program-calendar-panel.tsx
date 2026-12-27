"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "@/types/workout";
import {
  computeProgramSchedule,
  formatIsoDateLongEs,
  formatIsoDateShortEs,
} from "@/lib/training/programs";
import {
  assignTemplateToSchedule,
  deleteTrainingProgram,
  saveTrainingProgram,
  setActiveProgram,
} from "@/services/workouts/programs";
import { DAY_OF_WEEK_LABELS, DAY_OF_WEEK_SHORT } from "@/lib/training/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const PHASE_ACCENT_STYLES = [
  "border-accent/40 bg-accent-soft/40 text-accent",
  "border-info/40 bg-info-soft/40 text-info",
  "border-success/40 bg-success-soft/40 text-success",
  "border-warning/40 bg-warning-soft/40 text-warning",
];

interface DraftPhase {
  localKey: string;
  id?: string;
  name: string;
  duration_weeks: number;
  is_deload: boolean;
  focus: string;
}

function makeDefaultPhases(preset: "12w" | "3plus1"): DraftPhase[] {
  if (preset === "3plus1") {
    return [
      {
        localKey: "p-1",
        name: "Bloque de carga",
        duration_weeks: 3,
        is_deload: false,
        focus: "Progresión gradual de volumen y cargas",
      },
      {
        localKey: "p-2",
        name: "Semana de descarga",
        duration_weeks: 1,
        is_deload: true,
        focus: "Reducir volumen y recuperar frescura articular",
      },
    ];
  }
  return [
    {
      localKey: "p-1",
      name: "Fase 1 · Base",
      duration_weeks: 4,
      is_deload: false,
      focus: "Técnica, volumen base y tolerancia tendinosa",
    },
    {
      localKey: "p-2",
      name: "Fase 2 · Acumulación",
      duration_weeks: 4,
      is_deload: false,
      focus: "Incremento progresivo de carga y densidad",
    },
    {
      localKey: "p-3",
      name: "Fase 3 · Intensificación",
      duration_weeks: 4,
      is_deload: false,
      focus: "Consolidación de fuerza y picos de rendimiento",
    },
  ];
}

export function ProgramCalendarPanel({
  userId,
  programs,
  templates,
  todayIso,
  migrationPending,
  editorOpen,
  onEditorOpenChange,
  onStartTemplate,
  startingId,
  onMutated,
}: {
  userId: string;
  programs: TrainingProgramWithPhases[];
  templates: WorkoutTemplateWithExercises[];
  todayIso: string;
  migrationPending: boolean;
  editorOpen: boolean;
  onEditorOpenChange: (open: boolean) => void;
  onStartTemplate: (tpl: WorkoutTemplateWithExercises) => void;
  startingId: string | null;
  onMutated: () => void;
}) {
  const { toast } = useToast();

  const activeProgram = React.useMemo(
    () => programs.find((p) => p.is_active) ?? programs[0] ?? null,
    [programs]
  );

  const schedule = React.useMemo(
    () =>
      activeProgram ? computeProgramSchedule(activeProgram, templates, todayIso) : null,
    [activeProgram, templates, todayIso]
  );

  const defaultSelectedWeek =
    schedule?.currentWeekNumber ?? (schedule?.weeks[0]?.weekNumber ?? 1);
  const [selectedWeekNum, setSelectedWeekNum] = React.useState<number>(defaultSelectedWeek);

  const effectiveSelectedWeek = schedule?.weeks.some(
    (w) => w.weekNumber === selectedWeekNum
  )
    ? selectedWeekNum
    : defaultSelectedWeek;

  const selectedWeek =
    schedule?.weeks.find((w) => w.weekNumber === effectiveSelectedWeek) ??
    schedule?.weeks[0] ??
    null;

  // Estado del diálogo de creación/edición
  const [editingProgramId, setEditingProgramId] = React.useState<string | null>(null);
  const [formName, setFormName] = React.useState("Ciclo de entrenamiento");
  const [formDesc, setFormDesc] = React.useState("");
  const [formStartDate, setFormStartDate] = React.useState(todayIso);
  const [formIsActive, setFormIsActive] = React.useState(true);
  const [formPhases, setFormPhases] = React.useState<DraftPhase[]>(() =>
    makeDefaultPhases("12w")
  );
  const [saving, setSaving] = React.useState(false);

  const openCreateDialog = () => {
    setEditingProgramId(null);
    setFormName("Ciclo de entrenamiento");
    setFormDesc("");
    setFormStartDate(todayIso);
    setFormIsActive(true);
    setFormPhases(makeDefaultPhases("12w"));
    onEditorOpenChange(true);
  };

  const openEditDialog = (program: TrainingProgramWithPhases) => {
    setEditingProgramId(program.id);
    setFormName(program.name);
    setFormDesc(program.description ?? "");
    setFormStartDate(program.start_date.slice(0, 10));
    setFormIsActive(program.is_active);
    setFormPhases(
      program.phases.length > 0
        ? program.phases.map((phase, idx) => ({
            localKey: phase.id || `p-${idx}`,
            id: phase.id,
            name: phase.name,
            duration_weeks: phase.duration_weeks,
            is_deload: phase.is_deload,
            focus: phase.focus ?? "",
          }))
        : makeDefaultPhases("12w")
    );
    onEditorOpenChange(true);
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast({ title: "Ingresa un nombre para el ciclo", variant: "error" });
      return;
    }
    if (formPhases.length === 0) {
      toast({ title: "Añade al menos una fase al ciclo", variant: "error" });
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      await saveTrainingProgram(supabase, {
        id: editingProgramId ?? undefined,
        user_id: userId,
        name: formName,
        description: formDesc || null,
        start_date: formStartDate,
        is_active: formIsActive,
        phases: formPhases.map((p) => ({
          id: p.id,
          name: p.name,
          duration_weeks: p.duration_weeks,
          is_deload: p.is_deload,
          focus: p.focus || null,
        })),
      });
      toast({
        title: editingProgramId ? "Ciclo actualizado" : "Ciclo y fases creados",
        description: "Las fechas de cada fase y semana se calcularon automáticamente.",
        variant: "success",
      });
      onEditorOpenChange(false);
      onMutated();
    } catch (err) {
      toast({
        title: "No se pudo guardar el ciclo",
        description:
          err instanceof Error
            ? err.message
            : "Verifica que la migración SQL 005 esté aplicada en Supabase.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProgram = async (program: TrainingProgramWithPhases) => {
    if (
      !window.confirm(
        `¿Eliminar el ciclo "${program.name}"? Tus rutinas seguirán existiendo como independientes.`
      )
    ) {
      return;
    }
    try {
      const supabase = createClient();
      await deleteTrainingProgram(supabase, program.id);
      toast({ title: "Ciclo eliminado", variant: "success" });
      onMutated();
    } catch {
      toast({ title: "No se pudo eliminar el ciclo", variant: "error" });
    }
  };

  const handleActivateProgram = async (programId: string) => {
    try {
      const supabase = createClient();
      await setActiveProgram(supabase, userId, programId);
      toast({ title: "Ciclo activado", variant: "success" });
      onMutated();
    } catch {
      toast({ title: "No se pudo cambiar el ciclo activo", variant: "error" });
    }
  };

  const handleQuickAssignTemplate = async (
    templateId: string,
    phaseId: string,
    dayOfWeek: number
  ) => {
    if (templateId === "none") return;
    try {
      const supabase = createClient();
      await assignTemplateToSchedule(supabase, templateId, {
        phase_id: phaseId,
        day_of_week: dayOfWeek,
      });
      toast({
        title: "Rutina asignada al calendario",
        description: `Programada para el ${DAY_OF_WEEK_LABELS[dayOfWeek]}.`,
        variant: "success",
      });
      onMutated();
    } catch {
      toast({ title: "No se pudo asignar la rutina", variant: "error" });
    }
  };

  const moveDraftPhase = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= formPhases.length) return;
    setFormPhases((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const totalDraftWeeks = formPhases.reduce(
    (sum, p) => sum + Math.max(1, Number(p.duration_weeks) || 1),
    0
  );

  return (
    <div className="space-y-4">
      {migrationPending ? (
        <div className="rounded-2xl border border-warning/40 bg-warning-soft/30 p-4 text-sm text-warning space-y-1">
          <p className="font-semibold">
            Migración SQL 005 pendiente para Planificación por Fases y Calendario
          </p>
          <p className="text-xs leading-relaxed text-text-secondary">
            Ejecuta el archivo{" "}
            <code>supabase/migrations/20261226000005_periodized_programs_and_csv.sql</code>{" "}
            en Supabase → SQL Editor para habilitar los ciclos, las fases automáticas, el
            calendario integrado y los campos avanzados de importación CSV.
          </p>
        </div>
      ) : !schedule ? (
        <Card className="border-dashed border-border-strong p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                <CalendarDays className="h-4 w-4 text-accent" />
                Planificación por fases con calendario automático
              </div>
              <p className="max-w-xl text-xs text-text-secondary leading-relaxed">
                Define una fecha de inicio y la duración en semanas de cada fase. El
                calendario calculará automáticamente cuándo comienza y termina cada
                bloque, en qué semana vas y cuántos días faltan para cambiar de fase.
              </p>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4" />
              Crear ciclo / fases
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader className="space-y-3 border-b border-border bg-surface-elevated/30 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">
                    {schedule.cycleStatus === "upcoming"
                      ? `Comienza en ${schedule.daysUntilStart} día${schedule.daysUntilStart === 1 ? "" : "s"}`
                      : schedule.cycleStatus === "completed"
                        ? "Ciclo completado"
                        : `Semana ${schedule.currentWeekNumber} de ${schedule.totalWeeks}`}
                  </Badge>
                  {schedule.activePhase ? (
                    <Badge
                      variant="outline"
                      className={
                        schedule.activePhase.phase.is_deload
                          ? "border-warning/40 bg-warning-soft text-warning"
                          : "border-info/40 bg-info-soft text-info"
                      }
                    >
                      {schedule.activePhase.phase.name}
                      {schedule.activePhase.phase.is_deload ? " · Descarga" : ""}
                    </Badge>
                  ) : null}
                </div>
                <CardTitle className="text-lg">{schedule.program.name}</CardTitle>
                <p className="text-xs text-text-secondary tabular-nums">
                  Inicio: {formatIsoDateLongEs(schedule.cycleStartDate)}
                  {schedule.cycleEndDate
                    ? ` · Término estimado: ${formatIsoDateLongEs(schedule.cycleEndDate)}`
                    : ""}
                  {schedule.totalWeeks > 0 ? ` · ${schedule.totalWeeks} semanas` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {programs.length > 1 ? (
                  <Select
                    value={activeProgram?.id ?? ""}
                    onValueChange={handleActivateProgram}
                  >
                    <SelectTrigger className="h-9 w-[190px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {programs.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openEditDialog(schedule.program)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar ciclo
                </Button>
                <Button size="sm" variant="outline" onClick={openCreateDialog}>
                  <Plus className="h-3.5 w-3.5" />
                  Nuevo
                </Button>
                <Button
                  size="iconSm"
                  variant="ghost"
                  className="text-danger hover:bg-danger-soft hover:text-danger"
                  onClick={() => handleDeleteProgram(schedule.program)}
                  aria-label="Eliminar ciclo"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Indicador automático de próximo cambio de fase */}
            {schedule.phaseChangeDate && schedule.nextPhase ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-text-secondary">
                <CalendarClock className="h-4 w-4 text-accent" />
                <span>
                  Próximo cambio a{" "}
                  <strong className="text-text-primary">
                    {schedule.nextPhase.phase.name}
                  </strong>
                  :{" "}
                  <strong className="text-accent tabular-nums">
                    {formatIsoDateLongEs(schedule.phaseChangeDate)}
                  </strong>{" "}
                  (en {schedule.daysUntilPhaseChange} día
                  {schedule.daysUntilPhaseChange === 1 ? "" : "s"}).
                </span>
              </div>
            ) : schedule.cycleStatus === "upcoming" && schedule.nextPhase ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-text-secondary">
                <CalendarClock className="h-4 w-4 text-accent" />
                <span>
                  Primera fase ({schedule.nextPhase.phase.name}) inicia el{" "}
                  <strong className="text-accent tabular-nums">
                    {formatIsoDateLongEs(schedule.nextPhase.startDate)}
                  </strong>
                  .
                </span>
              </div>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
            {/* Línea de tiempo de fases */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {schedule.phases.map((item) => {
                const colorStyle =
                  PHASE_ACCENT_STYLES[item.phaseIndex % PHASE_ACCENT_STYLES.length];
                return (
                  <button
                    key={item.phase.id}
                    type="button"
                    onClick={() => setSelectedWeekNum(item.startWeek)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1",
                      item.status === "active"
                        ? colorStyle
                        : "border-border bg-surface hover:border-border-strong"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-90">
                        S{item.startWeek}–S{item.endWeek}
                      </span>
                      {item.status === "completed" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      ) : item.status === "active" ? (
                        <span className="rounded-md bg-bg/40 px-1.5 py-0.5 text-[10px] font-bold">
                          ACTUAL
                        </span>
                      ) : item.phase.is_deload ? (
                        <Badge
                          variant="outline"
                          className="border-warning/40 px-1.5 py-0 text-[10px] text-warning"
                        >
                          Descarga
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-text-primary leading-snug">
                      {item.phase.name}
                    </p>
                    <p className="text-[11px] text-text-secondary tabular-nums">
                      {formatIsoDateShortEs(item.startDate)} →{" "}
                      {formatIsoDateShortEs(item.endDate)} ({item.phase.duration_weeks}{" "}
                      sem)
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selector de semana dentro del ciclo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Calendario semanal (toca una semana)
                </p>
                {selectedWeek ? (
                  <p className="text-xs text-text-secondary tabular-nums">
                    S{selectedWeek.weekNumber}: {formatIsoDateShortEs(selectedWeek.startDate)}{" "}
                    – {formatIsoDateShortEs(selectedWeek.endDate)}
                  </p>
                ) : null}
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {schedule.weeks.map((week) => {
                  const selected = week.weekNumber === effectiveSelectedWeek;
                  return (
                    <button
                      key={week.weekNumber}
                      type="button"
                      onClick={() => setSelectedWeekNum(week.weekNumber)}
                      className={cn(
                        "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                        selected
                          ? "border-accent bg-accent text-accent-fg"
                          : week.isCurrentWeek
                            ? "border-accent/60 bg-accent-soft/40 text-accent"
                            : week.isDeload
                              ? "border-warning/40 bg-warning-soft/20 text-warning"
                              : "border-border bg-surface text-text-secondary hover:text-text-primary"
                      )}
                    >
                      S{week.weekNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grilla Lunes a Domingo de la semana seleccionada */}
            {selectedWeek ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
                {selectedWeek.days.map((day) => (
                  <div
                    key={day.dateIso}
                    className={cn(
                      "flex flex-col justify-between rounded-xl border p-2.5 space-y-2",
                      day.isToday
                        ? "border-accent bg-accent-soft/20"
                        : "border-border bg-surface-elevated/30"
                    )}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={cn(
                            "font-bold uppercase tracking-wider",
                            day.isToday ? "text-accent" : "text-text-muted"
                          )}
                        >
                          {DAY_OF_WEEK_SHORT[day.dayOfWeek]}
                        </span>
                        <span className="text-text-muted tabular-nums">
                          {formatIsoDateShortEs(day.dateIso)}
                        </span>
                      </div>

                      {day.templates.length > 0 ? (
                        <div className="space-y-1.5">
                          {day.templates.map((tpl) => (
                            <div
                              key={tpl.id}
                              className="rounded-lg border border-border bg-surface p-2 space-y-1.5"
                            >
                              <p className="text-xs font-semibold text-text-primary leading-tight">
                                {tpl.name}
                              </p>
                              <Button
                                size="sm"
                                className="h-7 w-full px-2 text-[11px]"
                                onClick={() => onStartTemplate(tpl)}
                                disabled={startingId !== null}
                              >
                                {startingId === tpl.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Play className="h-3 w-3 fill-current" />
                                )}
                                Entrenar
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="py-2 text-[11px] text-text-muted">
                          Descanso / Libre
                        </p>
                      )}
                    </div>

                    {templates.length > 0 ? (
                      <Select
                        value="none"
                        onValueChange={(tplId) =>
                          handleQuickAssignTemplate(
                            tplId,
                            selectedWeek.phaseId,
                            day.dayOfWeek
                          )
                        }
                      >
                        <SelectTrigger className="h-7 px-2 text-[10px] text-text-muted">
                          <SelectValue placeholder="+ Asignar" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">+ Asignar rutina</SelectItem>
                          {templates.map((tpl) => (
                            <SelectItem key={tpl.id} value={tpl.id}>
                              {tpl.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* Diálogo para crear o editar ciclo y sus fases */}
      <Dialog open={editorOpen} onOpenChange={onEditorOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {editingProgramId ? "Editar ciclo y fases" : "Crear ciclo por fases"}
            </DialogTitle>
            <DialogDescription>
              Elige la fecha de inicio y la duración en semanas de cada bloque. Las fechas
              de cambio de fase se actualizan automáticamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProgram} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prog-name">Nombre del ciclo *</Label>
                <Input
                  id="prog-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ej. Ciclo Primavera — Fuerza e Hipertrofia"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prog-start">Fecha de inicio *</Label>
                <Input
                  id="prog-start"
                  type="date"
                  value={formStartDate}
                  onChange={(e) => setFormStartDate(e.target.value)}
                  required
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prog-desc">Objetivo general (opcional)</Label>
              <Textarea
                id="prog-desc"
                rows={2}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Resumen de objetivos, criterios de descarga o progresión..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
              <div>
                <p className="text-sm font-medium text-text-primary">
                  Marcar como ciclo activo
                </p>
                <p className="text-xs text-text-muted">
                  Se mostrará en la pantalla Hoy con el entrenamiento del día.
                </p>
              </div>
              <Switch checked={formIsActive} onCheckedChange={setFormIsActive} />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-sm font-semibold">
                  Fases ({formPhases.length} · {totalDraftWeeks} semanas en total)
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setFormPhases(makeDefaultPhases("12w"))}
                  >
                    3 × 4 sem
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setFormPhases(makeDefaultPhases("3plus1"))}
                  >
                    3 + 1 descarga
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setFormPhases((prev) => [
                        ...prev,
                        {
                          localKey: `p-${Date.now()}`,
                          name: `Fase ${prev.length + 1}`,
                          duration_weeks: 4,
                          is_deload: false,
                          focus: "",
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Añadir fase
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5">
                {formPhases.map((phase, idx) => (
                  <div
                    key={phase.localKey}
                    className="space-y-2.5 rounded-xl border border-border bg-surface-elevated/40 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                        Fase {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="iconSm"
                          variant="ghost"
                          disabled={idx === 0}
                          onClick={() => moveDraftPhase(idx, -1)}
                          aria-label="Subir fase"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="iconSm"
                          variant="ghost"
                          disabled={idx === formPhases.length - 1}
                          onClick={() => moveDraftPhase(idx, 1)}
                          aria-label="Bajar fase"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="iconSm"
                          variant="ghost"
                          className="text-danger hover:bg-danger-soft hover:text-danger"
                          disabled={formPhases.length <= 1}
                          onClick={() =>
                            setFormPhases((prev) =>
                              prev.filter((row) => row.localKey !== phase.localKey)
                            )
                          }
                          aria-label="Quitar fase"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <Input
                        value={phase.name}
                        onChange={(e) =>
                          setFormPhases((prev) =>
                            prev.map((row) =>
                              row.localKey === phase.localKey
                                ? { ...row, name: e.target.value }
                                : row
                            )
                          )
                        }
                        placeholder="Nombre de la fase"
                        className="sm:col-span-2"
                      />
                      <Input
                        type="number"
                        min="1"
                        max="52"
                        value={phase.duration_weeks}
                        onChange={(e) =>
                          setFormPhases((prev) =>
                            prev.map((row) =>
                              row.localKey === phase.localKey
                                ? {
                                    ...row,
                                    duration_weeks: Math.max(
                                      1,
                                      Math.min(52, Number(e.target.value) || 1)
                                    ),
                                  }
                                : row
                            )
                          )
                        }
                        aria-label="Duración en semanas"
                        className="tabular-nums"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Input
                        value={phase.focus}
                        onChange={(e) =>
                          setFormPhases((prev) =>
                            prev.map((row) =>
                              row.localKey === phase.localKey
                                ? { ...row, focus: e.target.value }
                                : row
                            )
                          )
                        }
                        placeholder="Enfoque / criterio de avance (opcional)"
                        className="flex-1 text-xs"
                      />
                      <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                        <Switch
                          checked={phase.is_deload}
                          onCheckedChange={(checked) =>
                            setFormPhases((prev) =>
                              prev.map((row) =>
                                row.localKey === phase.localKey
                                  ? { ...row, is_deload: checked }
                                  : row
                              )
                            )
                          }
                        />
                        Descarga
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => onEditorOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : editingProgramId ? (
                  "Guardar cambios"
                ) : (
                  "Crear ciclo"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

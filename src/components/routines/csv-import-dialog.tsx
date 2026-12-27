"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  ExerciseModality,
  ExerciseRow,
  ExerciseTrackingType,
} from "@/types/database";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "@/types/workout";
import {
  generateSampleCsvTemplate,
  parseWorkoutCsv,
  type CsvParseResult,
  type InferredExerciseMeta,
} from "@/lib/csv/workout-csv";
import {
  importTemplatesBatch,
  type BatchImportCustomExerciseInput,
  type BatchImportTemplateInput,
} from "@/services/workouts/templates";
import {
  DAY_OF_WEEK_SHORT,
  MODALITY_LABELS,
  MUSCLE_GROUPS,
  SESSION_TYPE_LABELS,
  SET_PROTOCOL_SHORT_LABELS,
  TRACKING_TYPE_LABELS,
} from "@/lib/training/constants";
import { normalizeSearch } from "@/lib/utils";
import { ExercisePickerDialog } from "@/components/workout/exercise-picker-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

interface ExerciseResolution {
  mode: "catalog" | "create";
  exerciseId: string | null;
  primary_muscle: string;
  modality: ExerciseModality;
  tracking_type: ExerciseTrackingType;
  equipment: string;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function buildInitialResolutions(
  parsed: CsvParseResult
): Record<string, ExerciseResolution> {
  const map: Record<string, ExerciseResolution> = {};
  for (const routine of parsed.routines) {
    for (const ex of routine.exercises) {
      const key = normalizeSearch(ex.exerciseName);
      if (map[key]) continue;
      if (ex.match.exercise) {
        map[key] = {
          mode: "catalog",
          exerciseId: ex.match.exercise.id,
          ...ex.inferred,
        };
      } else {
        map[key] = {
          mode: "create",
          exerciseId: null,
          ...ex.inferred,
        };
      }
    }
  }
  return map;
}

export function CsvImportDialog({
  open,
  onOpenChange,
  userId,
  catalog,
  programs,
  existingTemplates,
  migrationPending,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  catalog: ExerciseRow[];
  programs: TrainingProgramWithPhases[];
  existingTemplates: WorkoutTemplateWithExercises[];
  migrationPending: boolean;
  onImported: () => void;
}) {
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [step, setStep] = React.useState<"upload" | "preview">("upload");
  const [rawText, setRawText] = React.useState("");
  const [parsed, setParsed] = React.useState<CsvParseResult | null>(null);
  const [resolutions, setResolutions] = React.useState<Record<string, ExerciseResolution>>(
    {}
  );
  const [phaseTarget, setPhaseTarget] = React.useState<string>("from_csv");
  const [duplicateStrategy, setDuplicateStrategy] = React.useState<"update" | "copy">(
    "update"
  );
  const [pickerTargetKey, setPickerTargetKey] = React.useState<string | null>(null);
  const [importing, setImporting] = React.useState(false);

  const phaseOptions = React.useMemo(() => {
    const out: { id: string; name: string; label: string }[] = [];
    for (const program of programs) {
      for (const phase of program.phases) {
        out.push({
          id: phase.id,
          name: phase.name,
          label: `${program.name} · ${phase.name}${phase.is_deload ? " (Descarga)" : ""}`,
        });
      }
    }
    return out;
  }, [programs]);

  const catalogById = React.useMemo(
    () => new Map(catalog.map((ex) => [ex.id, ex])),
    [catalog]
  );

  const uniqueUnmatchedOrFuzzy = React.useMemo(() => {
    if (!parsed) return [];
    const seen = new Set<string>();
    const list: {
      key: string;
      name: string;
      kind: "fuzzy" | "unmatched";
      inferred: InferredExerciseMeta;
      suggestedName: string | null;
    }[] = [];
    for (const routine of parsed.routines) {
      for (const ex of routine.exercises) {
        if (ex.match.kind === "exact" || ex.match.kind === "alias") continue;
        const key = normalizeSearch(ex.exerciseName);
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({
          key,
          name: ex.exerciseName,
          kind: ex.match.kind,
          inferred: ex.inferred,
          suggestedName: ex.match.exercise?.name_es ?? null,
        });
      }
    }
    return list;
  }, [parsed]);

  const handleAnalyze = (content?: string) => {
    const text = content ?? rawText;
    if (!text.trim()) {
      toast({
        title: "Carga un archivo o pega contenido CSV",
        variant: "error",
      });
      return;
    }
    const result = parseWorkoutCsv(text, catalog, 90);
    setParsed(result);
    setResolutions(buildInitialResolutions(result));
    if (phaseOptions.length === 0) {
      setPhaseTarget("none");
    } else {
      const hasPhaseCol = result.detectedColumns.includes("fase");
      setPhaseTarget(hasPhaseCol ? "from_csv" : "none");
    }
    setStep("preview");
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setRawText(text);
      handleAnalyze(text);
    } catch {
      toast({ title: "No se pudo leer el archivo seleccionado", variant: "error" });
    }
  };

  const resolvePhaseIdForRoutine = (phaseNameFromCsv: string | null): string | null => {
    if (phaseTarget === "none" || phaseOptions.length === 0) return null;
    if (phaseTarget !== "from_csv") return phaseTarget;
    if (!phaseNameFromCsv) return null;
    const norm = normalizeSearch(phaseNameFromCsv);
    const exact = phaseOptions.find((opt) => normalizeSearch(opt.name) === norm);
    if (exact) return exact.id;
    const partial = phaseOptions.find(
      (opt) =>
        normalizeSearch(opt.name).includes(norm) ||
        norm.includes(normalizeSearch(opt.name))
    );
    return partial?.id ?? null;
  };

  const handleConfirmImport = async () => {
    if (!parsed || parsed.routines.length === 0 || parsed.errors.length > 0) return;

    setImporting(true);
    try {
      const customExercises: BatchImportCustomExerciseInput[] = [];
      const customKeysAdded = new Set<string>();

      for (const routine of parsed.routines) {
        for (const ex of routine.exercises) {
          const key = normalizeSearch(ex.exerciseName);
          const res = resolutions[key];
          if (res?.mode === "create" && !customKeysAdded.has(key)) {
            customKeysAdded.add(key);
            customExercises.push({
              key,
              name_es: ex.exerciseName,
              canonical_name_en: ex.exerciseName,
              primary_muscle: res.primary_muscle,
              modality: res.modality,
              tracking_type: res.tracking_type,
              equipment: res.equipment,
            });
          }
        }
      }

      const templatesToImport: BatchImportTemplateInput[] = parsed.routines.map(
        (routine) => {
          const phaseId = resolvePhaseIdForRoutine(routine.phaseName);
          const matchingExisting =
            duplicateStrategy === "update"
              ? existingTemplates.find(
                  (tpl) =>
                    normalizeSearch(tpl.name) === normalizeSearch(routine.name) &&
                    (tpl.phase_id ?? null) === phaseId
                ) ?? null
              : null;

          return {
            existing_template_id: matchingExisting?.id ?? null,
            name: routine.name,
            description: routine.description,
            session_type: routine.session_type,
            estimated_duration_min: routine.estimated_duration_min,
            phase_id: phaseId,
            day_of_week: routine.day_of_week,
            warmup_notes: routine.warmup_notes,
            safety_notes: routine.safety_notes,
            exercises: routine.exercises.map((ex) => {
              const key = normalizeSearch(ex.exerciseName);
              const res = resolutions[key];
              return {
                exercise_id: res?.mode === "catalog" ? res.exerciseId : null,
                custom_exercise_key: res?.mode === "create" ? key : null,
                superset_group: ex.superset_group,
                set_protocol: ex.set_protocol,
                target_sets: ex.target_sets,
                target_reps_min: ex.target_reps_min,
                target_reps_max: ex.target_reps_max,
                target_duration_seconds: ex.target_duration_seconds,
                target_weight_kg: ex.target_weight_kg,
                tempo: ex.tempo,
                target_rir: ex.target_rir,
                target_rest_seconds: ex.target_rest_seconds,
                notes: ex.notes,
              };
            }),
          };
        }
      );

      const supabase = createClient();
      const summary = await importTemplatesBatch(supabase, {
        userId,
        customExercises,
        templates: templatesToImport,
      });

      toast({
        title: "Importación completada",
        description: `${summary.importedTemplates} creadas · ${summary.updatedTemplates} actualizadas · ${summary.createdExercises} ejercicios nuevos.`,
        variant: "success",
      });

      setStep("upload");
      setRawText("");
      setParsed(null);
      onOpenChange(false);
      onImported();
    } catch (err) {
      toast({
        title: "No se pudo importar el CSV",
        description:
          err instanceof Error
            ? err.message
            : "Verifica el formato y la conexión con Supabase.",
        variant: "error",
      });
    } finally {
      setImporting(false);
    }
  };

  const resetAndClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setStep("upload");
      setParsed(null);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={resetAndClose}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileSpreadsheet className="h-5 w-5 text-accent" />
              Importar entrenamientos desde CSV
            </DialogTitle>
            <DialogDescription>
              Compatible con archivos de Excel (punto y coma `;`), Google Sheets (coma
              `,`) o texto pegado con tabuladores. Los entrenamientos se importan por
              separado de las fechas del ciclo; luego puedes vincularlos a cualquier fase.
            </DialogDescription>
          </DialogHeader>

          {migrationPending ? (
            <div className="rounded-xl border border-warning/40 bg-warning-soft/40 p-3 text-xs text-warning">
              Aviso: la migración SQL 005 aún no se detecta en Supabase. Ejecútala en SQL
              Editor antes de importar fases, día semanal, carga objetivo, tempo o
              protocolo (Escalera 3-7 / AMRAP / Intervalos).
            </div>
          ) : null}

          {step === "upload" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadTextFile(
                      "plantilla-rutinas-basica.csv",
                      generateSampleCsvTemplate("basic", ";")
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Descargar plantilla básica (CSV)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadTextFile(
                      "plantilla-rutinas-avanzada.csv",
                      generateSampleCsvTemplate("advanced", ";")
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Descargar plantilla híbrida avanzada (CSV)
                </Button>
              </div>

              <div
                className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-strong bg-surface-elevated/40 p-6 text-center"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  void handleFileChange(file);
                }}
              >
                <Upload className="h-7 w-7 text-accent" />
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    Arrastra tu archivo .csv o selecciónalo
                  </p>
                  <p className="text-xs text-text-secondary">
                    Detecta automáticamente UTF-8, coma decimal (22,5) y separador `;` o
                    `,`
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleFileChange(file);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Elegir archivo CSV
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="csv-paste">
                  O pega las filas directamente desde Excel / Google Sheets
                </Label>
                <Textarea
                  id="csv-paste"
                  rows={6}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="rutina;dia;ejercicio;series;reps;peso_objetivo_kg;rir;descanso_seg&#10;Torso A;Lunes;Press banca con barra;4;6-8;60;2;150"
                  className="font-mono text-xs"
                />
              </div>

              <div className="rounded-xl border border-border bg-surface p-3.5 text-xs text-text-secondary space-y-1.5">
                <p className="font-semibold text-text-primary">
                  Columnas soportadas (obligatorias: <code>rutina</code> y{" "}
                  <code>ejercicio</code>)
                </p>
                <p className="leading-relaxed">
                  <strong>Sesión:</strong> <code>dia</code> (Lunes–Domingo o 1–7),{" "}
                  <code>fase</code>, <code>tipo_sesion</code> (fuerza / calistenia /
                  hibrido / cardio), <code>duracion_min</code>, <code>descripcion</code>,{" "}
                  <code>calentamiento</code>, <code>seguridad</code>.
                </p>
                <p className="leading-relaxed">
                  <strong>Ejercicio:</strong> <code>protocolo</code> (estandar /
                  escalera_3_7 / amrap / intervalos), <code>superserie</code> (A–F o
                  A1/SS1), <code>series</code>, <code>reps</code> (ej. 8-12 o 3-7),{" "}
                  <code>duracion_seg</code> (ej. 45s o 30 min),{" "}
                  <code>peso_objetivo_kg</code> (ej. 22,5 o +10), <code>tempo</code> (ej.
                  3-1-1), <code>rir</code> (ej. 2 o 1,5), <code>descanso_seg</code> (ej.
                  90s o 2,5 min), <code>notas</code>.
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => resetAndClose(false)}>
                  Cancelar
                </Button>
                <Button onClick={() => handleAnalyze()} disabled={!rawText.trim()}>
                  <Sparkles className="h-4 w-4" />
                  Analizar y previsualizar
                </Button>
              </div>
            </div>
          ) : parsed ? (
            <div className="space-y-5">
              {/* Resumen */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-[11px] text-text-muted">Rutinas</p>
                  <p className="text-xl font-bold text-text-primary tabular-nums">
                    {parsed.stats.routineCount}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-[11px] text-text-muted">Ejercicios</p>
                  <p className="text-xl font-bold text-text-primary tabular-nums">
                    {parsed.stats.exerciseCount}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-[11px] text-text-muted">Reconocidos</p>
                  <p className="text-xl font-bold text-success tabular-nums">
                    {parsed.stats.exactMatches + parsed.stats.aliasMatches}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-[11px] text-text-muted">Por revisar / nuevos</p>
                  <p className="text-xl font-bold text-warning tabular-nums">
                    {parsed.stats.fuzzyMatches + parsed.stats.unmatchedCount}
                  </p>
                </div>
              </div>

              {parsed.errors.length > 0 ? (
                <div className="space-y-1 rounded-xl border border-danger/40 bg-danger-soft/40 p-3.5 text-xs text-danger">
                  {parsed.errors.map((err, idx) => (
                    <p key={idx} className="font-medium">
                      • {err}
                    </p>
                  ))}
                </div>
              ) : null}

              {parsed.warnings.length > 0 ? (
                <div className="space-y-1 rounded-xl border border-warning/40 bg-warning-soft/30 p-3 text-xs text-warning">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Advertencias ({parsed.warnings.length})
                  </p>
                  <ul className="max-h-24 space-y-0.5 overflow-y-auto pl-4">
                    {parsed.warnings.map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Destino de fase y estrategia ante duplicados */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Asignación a fase del ciclo</Label>
                  <Select value={phaseTarget} onValueChange={setPhaseTarget}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        Sin fase (importar como rutinas independientes)
                      </SelectItem>
                      {phaseOptions.length > 0 ? (
                        <SelectItem value="from_csv">
                          Emparejar automáticamente por columna «fase» del CSV
                        </SelectItem>
                      ) : null}
                      {phaseOptions.map((opt) => (
                        <SelectItem key={opt.id} value={opt.id}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Si ya existe una rutina con el mismo nombre</Label>
                  <Select
                    value={duplicateStrategy}
                    onValueChange={(v) => setDuplicateStrategy(v as "update" | "copy")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="update">
                        Actualizar rutina existente (misma fase)
                      </SelectItem>
                      <SelectItem value="copy">Crear como una nueva copia</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Resolución de ejercicios nuevos o sugeridos */}
              {uniqueUnmatchedOrFuzzy.length > 0 ? (
                <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
                  <p className="text-sm font-semibold text-text-primary">
                    Revisa estos ejercicios ({uniqueUnmatchedOrFuzzy.length})
                  </p>
                  <p className="text-xs text-text-secondary">
                    Puedes vincularlos a un ejercicio del catálogo o crearlos
                    automáticamente como ejercicios personalizados.
                  </p>

                  <div className="space-y-2.5">
                    {uniqueUnmatchedOrFuzzy.map((item) => {
                      const res = resolutions[item.key];
                      const chosenCatalog =
                        res?.mode === "catalog" && res.exerciseId
                          ? catalogById.get(res.exerciseId)
                          : null;

                      return (
                        <div
                          key={item.key}
                          className="space-y-2 rounded-xl border border-border bg-surface-elevated/40 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-text-primary">
                                {item.name}
                              </span>
                              <Badge
                                variant="outline"
                                className={
                                  item.kind === "fuzzy"
                                    ? "border-info/40 text-info"
                                    : "border-warning/40 text-warning"
                                }
                              >
                                {item.kind === "fuzzy"
                                  ? `Sugerido: ${item.suggestedName}`
                                  : "Nuevo ejercicio"}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant={res?.mode === "catalog" ? "default" : "outline"}
                                onClick={() => setPickerTargetKey(item.key)}
                              >
                                <Search className="h-3.5 w-3.5" />
                                {chosenCatalog
                                  ? `Vinculado: ${chosenCatalog.name_es}`
                                  : "Elegir del catálogo"}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant={res?.mode === "create" ? "secondary" : "ghost"}
                                onClick={() =>
                                  setResolutions((prev) => ({
                                    ...prev,
                                    [item.key]: {
                                      ...(prev[item.key] ?? item.inferred),
                                      mode: "create",
                                      exerciseId: null,
                                    },
                                  }))
                                }
                              >
                                Crear personalizado
                              </Button>
                            </div>
                          </div>

                          {res?.mode === "create" ? (
                            <div className="grid gap-2 sm:grid-cols-3">
                              <Select
                                value={res.primary_muscle}
                                onValueChange={(v) =>
                                  setResolutions((prev) => ({
                                    ...prev,
                                    [item.key]: { ...prev[item.key], primary_muscle: v },
                                  }))
                                }
                              >
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {MUSCLE_GROUPS.map((m) => (
                                    <SelectItem key={m} value={m}>
                                      {m}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={res.modality}
                                onValueChange={(v) =>
                                  setResolutions((prev) => ({
                                    ...prev,
                                    [item.key]: {
                                      ...prev[item.key],
                                      modality: v as ExerciseModality,
                                    },
                                  }))
                                }
                              >
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {(
                                    Object.keys(MODALITY_LABELS) as ExerciseModality[]
                                  ).map((k) => (
                                    <SelectItem key={k} value={k}>
                                      {MODALITY_LABELS[k]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={res.tracking_type}
                                onValueChange={(v) =>
                                  setResolutions((prev) => ({
                                    ...prev,
                                    [item.key]: {
                                      ...prev[item.key],
                                      tracking_type: v as ExerciseTrackingType,
                                    },
                                  }))
                                }
                              >
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {(
                                    Object.keys(
                                      TRACKING_TYPE_LABELS
                                    ) as ExerciseTrackingType[]
                                  ).map((k) => (
                                    <SelectItem key={k} value={k}>
                                      {TRACKING_TYPE_LABELS[k]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Previsualización estructurada */}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-text-primary">
                  Previsualización de rutinas ({parsed.routines.length})
                </p>
                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {parsed.routines.map((routine) => {
                    const resolvedPhaseId = resolvePhaseIdForRoutine(routine.phaseName);
                    const phaseLabel = resolvedPhaseId
                      ? phaseOptions.find((p) => p.id === resolvedPhaseId)?.name
                      : null;

                    return (
                      <div
                        key={routine.key}
                        className="rounded-xl border border-border bg-surface p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-text-primary">
                              {routine.name}
                            </p>
                            <Badge variant="outline">
                              {SESSION_TYPE_LABELS[routine.session_type]}
                            </Badge>
                            {routine.day_of_week ? (
                              <Badge variant="accent">
                                {DAY_OF_WEEK_SHORT[routine.day_of_week]}
                              </Badge>
                            ) : null}
                            {phaseLabel ? (
                              <Badge variant="outline">{phaseLabel}</Badge>
                            ) : null}
                          </div>
                          {routine.estimated_duration_min ? (
                            <span className="text-xs text-text-muted tabular-nums">
                              ~{routine.estimated_duration_min} min
                            </span>
                          ) : null}
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-border text-text-muted">
                                <th className="py-1.5 pr-2 font-medium">Ejercicio</th>
                                <th className="py-1.5 pr-2 font-medium">Series × Obj.</th>
                                <th className="py-1.5 pr-2 font-medium">Carga</th>
                                <th className="py-1.5 pr-2 font-medium">Tempo / RIR</th>
                                <th className="py-1.5 font-medium">Desc.</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                              {routine.exercises.map((ex, i) => (
                                <tr key={`${routine.key}-${i}`} className="tabular-nums">
                                  <td className="py-1.5 pr-2 text-text-primary">
                                    {ex.superset_group ? (
                                      <span className="mr-1 rounded bg-accent-soft px-1 text-[10px] font-bold text-accent">
                                        {ex.superset_group}
                                      </span>
                                    ) : null}
                                    {ex.exerciseName}
                                    {ex.set_protocol !== "standard" ? (
                                      <span className="ml-1.5 text-[10px] font-semibold text-warning">
                                        [{SET_PROTOCOL_SHORT_LABELS[ex.set_protocol]}]
                                      </span>
                                    ) : null}
                                  </td>
                                  <td className="py-1.5 pr-2 text-text-secondary">
                                    {ex.target_sets}×
                                    {ex.target_duration_seconds
                                      ? `${ex.target_duration_seconds}s`
                                      : ex.target_reps_min
                                        ? `${ex.target_reps_min}${
                                            ex.target_reps_max &&
                                            ex.target_reps_max !== ex.target_reps_min
                                              ? `-${ex.target_reps_max}`
                                              : ""
                                          }`
                                        : "—"}
                                  </td>
                                  <td className="py-1.5 pr-2 text-text-secondary">
                                    {ex.target_weight_kg !== null
                                      ? `${ex.target_weight_kg} kg`
                                      : "—"}
                                  </td>
                                  <td className="py-1.5 pr-2 text-text-secondary">
                                    {ex.tempo ?? "—"}
                                    {ex.target_rir !== null
                                      ? ` · RIR ${ex.target_rir}`
                                      : ""}
                                  </td>
                                  <td className="py-1.5 text-text-secondary">
                                    {ex.target_rest_seconds}s
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Button variant="ghost" onClick={() => setStep("upload")}>
                  Volver a editar CSV
                </Button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => resetAndClose(false)}>
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleConfirmImport}
                    disabled={
                      importing ||
                      parsed.errors.length > 0 ||
                      parsed.routines.length === 0
                    }
                  >
                    {importing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Importando...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Importar {parsed.routines.length} rutina
                        {parsed.routines.length === 1 ? "" : "s"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ExercisePickerDialog
        open={pickerTargetKey !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPickerTargetKey(null);
        }}
        exercises={catalog}
        title="Vincular ejercicio del CSV"
        confirmLabel="Vincular este ejercicio"
        onSelect={(selected) => {
          if (!pickerTargetKey) return;
          setResolutions((prev) => ({
            ...prev,
            [pickerTargetKey]: {
              ...(prev[pickerTargetKey] ?? {
                primary_muscle: selected.primary_muscle,
                modality: selected.modality,
                tracking_type: selected.tracking_type,
                equipment: selected.equipment,
              }),
              mode: "catalog",
              exerciseId: selected.id,
            },
          }));
          setPickerTargetKey(null);
        }}
      />
    </>
  );
}

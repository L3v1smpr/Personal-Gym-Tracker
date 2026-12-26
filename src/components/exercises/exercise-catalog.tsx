"use client";

import * as React from "react";
import Link from "next/link";
import { Pencil, Plus, Search, Trash2, Video } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ExerciseRow } from "@/types/database";
import type { ExerciseMediaAsset } from "@/types/workout";
import { filterExercisesBilingual } from "@/services/workouts/exercises";
import {
  MODALITY_LABELS,
  MUSCLE_GROUPS,
  TRACKING_TYPE_LABELS,
} from "@/lib/training/constants";
import { ExerciseFormDialog } from "@/components/exercises/exercise-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";

export function ExerciseCatalog({
  initialExercises,
  initialMediaMap,
  userId,
}: {
  initialExercises: ExerciseRow[];
  initialMediaMap: Record<string, ExerciseMediaAsset>;
  userId: string;
}) {
  const { toast } = useToast();
  const [exercises, setExercises] = React.useState<ExerciseRow[]>(initialExercises);
  const [query, setQuery] = React.useState("");
  const [muscle, setMuscle] = React.useState("all");
  const [modality, setModality] = React.useState("all");
  const [equipment, setEquipment] = React.useState("all");
  const [onlyCustom, setOnlyCustom] = React.useState(false);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingExercise, setEditingExercise] = React.useState<ExerciseRow | null>(null);

  const equipmentOptions = React.useMemo(() => {
    const set = new Set<string>();
    exercises.forEach((ex) => {
      if (ex.equipment) set.add(ex.equipment);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [exercises]);

  const filtered = React.useMemo(
    () =>
      filterExercisesBilingual(exercises, {
        query,
        muscle,
        modality,
        equipment,
        onlyCustom,
      }),
    [exercises, query, muscle, modality, equipment, onlyCustom]
  );

  const handleSaved = (saved: ExerciseRow) => {
    setExercises((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      const next = exists
        ? prev.map((item) => (item.id === saved.id ? saved : item))
        : [...prev, saved];
      return next.sort((a, b) => a.name_es.localeCompare(b.name_es, "es"));
    });
  };

  const handleDelete = async (ex: ExerciseRow) => {
    if (!window.confirm(`¿Eliminar el ejercicio "${ex.name_es}"?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("exercises").delete().eq("id", ex.id);
    if (error) {
      toast({
        title: "No se pudo eliminar",
        description:
          "El ejercicio puede estar usado en alguna rutina o sesión registrada.",
        variant: "error",
      });
      return;
    }
    setExercises((prev) => prev.filter((item) => item.id !== ex.id));
    toast({ title: "Ejercicio eliminado", variant: "success" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Biblioteca de ejercicios
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Busca en español o inglés entre{" "}
            <span className="font-semibold text-text-primary tabular-nums">
              {exercises.length}
            </span>{" "}
            ejercicios con soporte de animaciones 3D MoveKit.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingExercise(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Nuevo ejercicio
        </Button>
      </div>

      {/* Filtros */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, músculo o alias (ej. sentadilla, squat, pull up, dominadas)..."
            className="pl-10"
            aria-label="Buscar ejercicios"
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={muscle} onValueChange={setMuscle}>
            <SelectTrigger aria-label="Filtrar por músculo">
              <SelectValue placeholder="Músculo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los músculos</SelectItem>
              {MUSCLE_GROUPS.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={modality} onValueChange={setModality}>
            <SelectTrigger aria-label="Filtrar por modalidad">
              <SelectValue placeholder="Modalidad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las modalidades</SelectItem>
              {Object.entries(MODALITY_LABELS).map(([k, label]) => (
                <SelectItem key={k} value={k}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={equipment} onValueChange={setEquipment}>
            <SelectTrigger aria-label="Filtrar por equipamiento">
              <SelectValue placeholder="Equipamiento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo equipamiento</SelectItem>
              {equipmentOptions.map((eq) => (
                <SelectItem key={eq} value={eq}>
                  {eq}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <label className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border-strong bg-surface-elevated px-3.5 text-sm text-text-secondary cursor-pointer">
            <span>Solo personalizados</span>
            <Switch checked={onlyCustom} onCheckedChange={setOnlyCustom} />
          </label>
        </div>
      </div>

      {/* Resultados */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center">
          <p className="text-base font-semibold text-text-primary">
            No se encontraron ejercicios
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            Prueba otro término en español o inglés, o crea un ejercicio personalizado.
          </p>
          <Button
            className="mt-4"
            variant="secondary"
            onClick={() => {
              setQuery("");
              setMuscle("all");
              setModality("all");
              setEquipment("all");
              setOnlyCustom(false);
            }}
          >
            Limpiar filtros
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ex) => {
            const media = initialMediaMap[ex.id];
            const has3D = media && media.source !== "fallback" && media.posterUrl;
            const isCustom = Boolean(ex.user_id);
            return (
              <article
                key={ex.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-border-strong"
              >
                <Link href={`/ejercicios/${ex.id}`} className="block flex-1">
                  {has3D ? (
                    <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-[#f4f5f7]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={media.posterUrl ?? undefined}
                        alt={ex.name_es}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Video className="h-3 w-3 text-[#C6F135]" />
                        3D
                      </span>
                    </div>
                  ) : null}

                  <div className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-text-primary leading-snug group-hover:text-accent transition-colors">
                          {ex.name_es}
                        </h2>
                        <p className="mt-0.5 truncate text-xs text-text-muted">
                          {ex.canonical_name_en}
                        </p>
                      </div>
                      {isCustom ? (
                        <Badge variant="info" className="shrink-0">
                          Propio
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="accent">{ex.primary_muscle}</Badge>
                      <Badge>{MODALITY_LABELS[ex.modality]}</Badge>
                    </div>

                    <p className="text-xs text-text-secondary">
                      {ex.equipment} · {TRACKING_TYPE_LABELS[ex.tracking_type]}
                    </p>
                  </div>
                </Link>

                {isCustom ? (
                  <div className="flex items-center justify-end gap-1 border-t border-border px-3 py-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingExercise(ex);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(ex)}
                      className="text-danger hover:text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </Button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <ExerciseFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        userId={userId}
        initial={editingExercise}
        onSaved={handleSaved}
      />
    </div>
  );
}

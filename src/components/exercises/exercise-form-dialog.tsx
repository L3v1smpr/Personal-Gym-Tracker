"use client";

import * as React from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  ExerciseModality,
  ExerciseRow,
  ExerciseTrackingType,
} from "@/types/database";
import {
  MODALITY_LABELS,
  MUSCLE_GROUPS,
  TRACKING_TYPE_LABELS,
} from "@/lib/training/constants";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { useToast } from "@/components/ui/toast";

interface ExerciseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  initial?: ExerciseRow | null;
  onSaved: (exercise: ExerciseRow) => void;
}

function ExerciseFormBody({
  userId,
  initial,
  onSaved,
  onClose,
}: {
  userId: string;
  initial?: ExerciseRow | null;
  onSaved: (exercise: ExerciseRow) => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const isEditing = Boolean(initial);

  const [nameEs, setNameEs] = React.useState(initial?.name_es ?? "");
  const [canonicalNameEn, setCanonicalNameEn] = React.useState(
    initial?.canonical_name_en ?? ""
  );
  const [aliasesEs, setAliasesEs] = React.useState(
    (initial?.aliases_es ?? []).join(", ")
  );
  const [aliasesEn, setAliasesEn] = React.useState(
    (initial?.aliases_en ?? []).join(", ")
  );
  const [modality, setModality] = React.useState<ExerciseModality>(
    initial?.modality ?? "dumbbell"
  );
  const [trackingType, setTrackingType] = React.useState<ExerciseTrackingType>(
    initial?.tracking_type ?? "weight_reps"
  );
  const [primaryMuscle, setPrimaryMuscle] = React.useState<string>(
    initial?.primary_muscle ?? "Pecho"
  );
  const [secondaryMuscles, setSecondaryMuscles] = React.useState<string[]>(
    initial?.secondary_muscles ?? []
  );
  const [equipment, setEquipment] = React.useState(initial?.equipment ?? "Mancuernas");
  const [cues, setCues] = React.useState<string[]>(
    initial?.execution_cues?.length ? [...initial.execution_cues] : [""]
  );
  const [movekitId, setMovekitId] = React.useState(initial?.movekit_exercise_id ?? "");
  const [anatomyUrl, setAnatomyUrl] = React.useState(
    initial?.anatomy_reference_url ?? ""
  );
  const [saving, setSaving] = React.useState(false);

  const toggleSecondary = (muscle: string) => {
    setSecondaryMuscles((prev) =>
      prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEs.trim() || !canonicalNameEn.trim()) {
      toast({
        title: "Campos requeridos",
        description: "Ingresa el nombre en español y el nombre técnico en inglés.",
        variant: "error",
      });
      return;
    }

    const cleanUrl = anatomyUrl.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      toast({
        title: "URL anatómica inválida",
        description: "El enlace debe comenzar con https:// o http://.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        user_id: userId,
        name_es: nameEs.trim(),
        canonical_name_en: canonicalNameEn.trim(),
        aliases_es: aliasesEs
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        aliases_en: aliasesEn
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        modality,
        tracking_type: trackingType,
        primary_muscle: primaryMuscle,
        secondary_muscles: secondaryMuscles.filter((m) => m !== primaryMuscle),
        equipment: equipment.trim() || "Ninguno",
        execution_cues: cues.map((c) => c.trim()).filter(Boolean),
        movekit_exercise_id: movekitId.trim() || null,
        anatomy_reference_url: cleanUrl || null,
      };

      const { data, error } =
        isEditing && initial
          ? await supabase
              .from("exercises")
              .update(payload)
              .eq("id", initial.id)
              .select("*")
              .single()
          : await supabase.from("exercises").insert(payload).select("*").single();

      if (error || !data) {
        toast({
          title: "No se pudo guardar el ejercicio",
          description: error?.message ?? "Intenta nuevamente.",
          variant: "error",
        });
        return;
      }

      toast({
        title: isEditing ? "Ejercicio actualizado" : "Ejercicio creado",
        variant: "success",
      });
      onSaved(data);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ex-name-es">Nombre en español *</Label>
          <Input
            id="ex-name-es"
            value={nameEs}
            onChange={(e) => setNameEs(e.target.value)}
            placeholder="Ej. Remo Seal con Mancuernas"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ex-name-en">Nombre canónico en inglés *</Label>
          <Input
            id="ex-name-en"
            value={canonicalNameEn}
            onChange={(e) => setCanonicalNameEn(e.target.value)}
            placeholder="Ej. Dumbbell Seal Row"
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ex-aliases-es">Alias en español (separados por coma)</Label>
          <Input
            id="ex-aliases-es"
            value={aliasesEs}
            onChange={(e) => setAliasesEs(e.target.value)}
            placeholder="remo foca, remo en banco"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ex-aliases-en">Alias en inglés (separados por coma)</Label>
          <Input
            id="ex-aliases-en"
            value={aliasesEn}
            onChange={(e) => setAliasesEn(e.target.value)}
            placeholder="seal row, chest supported row"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Modalidad</Label>
          <Select
            value={modality}
            onValueChange={(v) => setModality(v as ExerciseModality)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MODALITY_LABELS).map(([k, label]) => (
                <SelectItem key={k} value={k}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Tipo de registro</Label>
          <Select
            value={trackingType}
            onValueChange={(v) => setTrackingType(v as ExerciseTrackingType)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TRACKING_TYPE_LABELS).map(([k, label]) => (
                <SelectItem key={k} value={k}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Músculo principal</Label>
          <Select value={primaryMuscle} onValueChange={setPrimaryMuscle}>
            <SelectTrigger>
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
        </div>
      </div>

      <div className="space-y-2">
        <Label>Músculos secundarios</Label>
        <div className="flex flex-wrap gap-1.5">
          {MUSCLE_GROUPS.filter((m) => m !== primaryMuscle).map((muscle) => {
            const selected = secondaryMuscles.includes(muscle);
            return (
              <button
                key={muscle}
                type="button"
                onClick={() => toggleSecondary(muscle)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  selected
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface-elevated text-text-secondary hover:text-text-primary"
                }`}
              >
                {muscle}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ex-equipment">Equipamiento</Label>
          <Input
            id="ex-equipment"
            value={equipment}
            onChange={(e) => setEquipment(e.target.value)}
            placeholder="Ej. Mancuernas y banco"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ex-movekit">ID o slug MoveKit (opcional)</Label>
          <Input
            id="ex-movekit"
            value={movekitId}
            onChange={(e) => setMovekitId(e.target.value)}
            placeholder="Ej. dumbbell-goblet-squat"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ex-anatomy">URL de referencia anatómica (opcional)</Label>
        <Input
          id="ex-anatomy"
          type="url"
          value={anatomyUrl}
          onChange={(e) => setAnatomyUrl(e.target.value)}
          placeholder="https://anatobase.com/..."
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Tips técnicos de ejecución (español)</Label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setCues((prev) => [...prev, ""])}
          >
            <Plus className="h-3.5 w-3.5" />
            Añadir tip
          </Button>
        </div>
        <div className="space-y-2">
          {cues.map((cue, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                value={cue}
                onChange={(e) =>
                  setCues((prev) =>
                    prev.map((item, i) => (i === idx ? e.target.value : item))
                  )
                }
                placeholder={`Indicador técnico ${idx + 1}`}
              />
              {cues.length > 1 ? (
                <Button
                  type="button"
                  size="iconSm"
                  variant="ghost"
                  onClick={() => setCues((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Eliminar tip"
                >
                  <Trash2 className="h-4 w-4 text-text-muted" />
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <DialogFooter className="pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Guardando...
            </>
          ) : isEditing ? (
            "Guardar cambios"
          ) : (
            "Crear ejercicio"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ExerciseFormDialog({
  open,
  onOpenChange,
  userId,
  initial,
  onSaved,
}: ExerciseFormDialogProps) {
  const isEditing = Boolean(initial);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar ejercicio personalizado" : "Nuevo ejercicio personalizado"}
          </DialogTitle>
          <DialogDescription>
            Mantén el nombre en inglés para vincular fácilmente animaciones 3D de MoveKit y
            habilitar búsqueda bilingüe.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ExerciseFormBody
            key={initial?.id ?? "new-exercise"}
            userId={userId}
            initial={initial}
            onSaved={onSaved}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

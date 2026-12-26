"use client";

import * as React from "react";
import type { OverallFeeling, WorkoutSessionRow } from "@/types/database";
import { FEELING_OPTIONS } from "@/lib/training/constants";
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
import { Textarea } from "@/components/ui/textarea";

type FeelingsSnapshot = Pick<
  WorkoutSessionRow,
  | "bodyweight_kg_snapshot"
  | "pre_energy_level"
  | "perceived_fatigue"
  | "muscle_soreness"
  | "sleep_quality"
  | "overall_feeling"
  | "notes"
>;

interface FeelingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: FeelingsSnapshot;
  mode?: "edit" | "finish";
  onSave: (patch: Partial<FeelingsSnapshot>, shouldComplete: boolean) => void;
}

function ScaleSelector({
  label,
  value,
  onChange,
  lowLabel,
  highLabel,
}: {
  label: string;
  value: number | null;
  onChange: (next: number) => void;
  lowLabel: string;
  highLabel: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-text-muted tabular-nums">
          {value ? `${value}/5` : "Sin marcar"}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onChange(num)}
            className={`min-h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors cursor-pointer ${
              value === num
                ? "border-accent bg-accent text-accent-fg"
                : "border-border-strong bg-surface-elevated text-text-secondary hover:text-text-primary"
            }`}
          >
            {num}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-text-muted">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  );
}

function FeelingsFormBody({
  session,
  mode,
  onSave,
  onClose,
}: {
  session: FeelingsSnapshot;
  mode: "edit" | "finish";
  onSave: (patch: Partial<FeelingsSnapshot>, shouldComplete: boolean) => void;
  onClose: () => void;
}) {
  const [bw, setBw] = React.useState(
    session.bodyweight_kg_snapshot ? String(session.bodyweight_kg_snapshot) : ""
  );
  const [energy, setEnergy] = React.useState<number | null>(session.pre_energy_level);
  const [fatigue, setFatigue] = React.useState<number | null>(session.perceived_fatigue);
  const [soreness, setSoreness] = React.useState<number | null>(session.muscle_soreness);
  const [sleep, setSleep] = React.useState<number | null>(session.sleep_quality);
  const [feeling, setFeeling] = React.useState<OverallFeeling | null>(
    session.overall_feeling
  );
  const [notes, setNotes] = React.useState(session.notes ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedBw = bw.trim() ? Number(bw.replace(",", ".")) : null;
    onSave(
      {
        bodyweight_kg_snapshot:
          parsedBw !== null &&
          !Number.isNaN(parsedBw) &&
          parsedBw >= 20 &&
          parsedBw <= 400
            ? parsedBw
            : null,
        pre_energy_level: energy,
        perceived_fatigue: fatigue,
        muscle_soreness: soreness,
        sleep_quality: sleep,
        overall_feeling: feeling,
        notes: notes.trim() || null,
      },
      mode === "finish"
    );
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="feel-bw">Peso corporal del día (kg)</Label>
        <Input
          id="feel-bw"
          type="number"
          step="0.1"
          min="20"
          max="400"
          inputMode="decimal"
          value={bw}
          onChange={(e) => setBw(e.target.value)}
          placeholder="Ej. 76.4"
          className="tabular-nums"
        />
      </div>

      <div className="space-y-2">
        <Label>Sensación general</Label>
        <div className="flex flex-wrap gap-2">
          {FEELING_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFeeling(opt.value)}
              className={`min-h-10 rounded-xl border px-3 text-sm font-semibold transition-colors cursor-pointer ${
                feeling === opt.value
                  ? opt.colorClass
                  : "border-border-strong bg-surface-elevated text-text-secondary hover:text-text-primary"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ScaleSelector
          label="Energía previa"
          value={energy}
          onChange={setEnergy}
          lowLabel="Muy baja"
          highLabel="Al máximo"
        />
        <ScaleSelector
          label="Fatiga percibida"
          value={fatigue}
          onChange={setFatigue}
          lowLabel="Fresco"
          highLabel="Exhausto"
        />
        <ScaleSelector
          label="Agujetas / dolor muscular"
          value={soreness}
          onChange={setSoreness}
          lowLabel="Ninguna"
          highLabel="Intensas"
        />
        <ScaleSelector
          label="Calidad del sueño"
          value={sleep}
          onChange={setSleep}
          lowLabel="Pésima"
          highLabel="Excelente"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="feel-notes">Notas libres de la sesión</Label>
        <Textarea
          id="feel-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ej. Molestia leve en hombro izquierdo, buena técnica en sentadilla, repetir carga la próxima semana..."
          rows={3}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" size="lg">
          {mode === "finish" ? "Guardar y finalizar sesión" : "Guardar sensaciones"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function FeelingsDialog({
  open,
  onOpenChange,
  session,
  mode = "edit",
  onSave,
}: FeelingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "finish" ? "Finalizar sesión y sensaciones" : "Sensaciones y estado"}
          </DialogTitle>
          <DialogDescription>
            Registra cómo te sentiste hoy para correlacionar fatiga, sueño y rendimiento en
            tu panel de progreso y reportes PDF.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <FeelingsFormBody
            key={`${mode}-${session.overall_feeling ?? "none"}`}
            session={session}
            mode={mode}
            onSave={onSave}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

import type {
  ExerciseModality,
  ExerciseTrackingType,
  OverallFeeling,
  SessionType,
  SetProtocol,
  WorkoutSetType,
} from "@/types/database";

export const MUSCLE_GROUPS = [
  "Pecho",
  "Espalda",
  "Cuádriceps",
  "Isquiotibiales",
  "Glúteos",
  "Hombros",
  "Bíceps",
  "Tríceps",
  "Gemelos",
  "Core",
  "Lumbar",
  "Antebrazos",
  "Trapecio",
  "Cardio",
] as const;

export const MODALITY_LABELS: Record<ExerciseModality, string> = {
  barbell: "Barra",
  dumbbell: "Mancuernas",
  machine: "Máquina",
  cable: "Polea",
  free_weight: "Peso libre",
  calisthenics_bodyweight: "Calistenia libre",
  calisthenics_weighted: "Calistenia lastrada",
  isometric_time: "Isométrico (tiempo)",
  cardio_sport: "Cardio / Deporte",
};

export const TRACKING_TYPE_LABELS: Record<ExerciseTrackingType, string> = {
  weight_reps: "Peso × Reps",
  bodyweight_reps: "Peso corporal × Reps",
  weighted_bodyweight_reps: "Peso corporal + Lastre × Reps",
  assisted_bodyweight_reps: "Asistido × Reps",
  duration_only: "Duración",
  distance_duration: "Distancia y Duración",
};

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  strength: "Fuerza",
  calisthenics: "Calistenia",
  hybrid: "Híbrido",
  cardio_sport: "Cardio / Deporte",
};

export const SET_TYPE_LABELS: Record<WorkoutSetType, string> = {
  warmup: "Calentamiento",
  working: "Efectiva",
  dropset: "Dropset",
  failure: "Fallo",
};

export const SET_TYPE_SHORT: Record<WorkoutSetType, string> = {
  warmup: "C",
  working: "T",
  dropset: "D",
  failure: "F",
};

export const FEELING_OPTIONS: {
  value: OverallFeeling;
  label: string;
  description: string;
  colorClass: string;
}[] = [
  {
    value: "excelente",
    label: "Excelente",
    description: "Fuerza y enfoque al máximo",
    colorClass: "bg-success-soft text-success border-success/30",
  },
  {
    value: "bien",
    label: "Bien",
    description: "Buen ritmo y control técnico",
    colorClass: "bg-accent-soft text-accent border-accent/30",
  },
  {
    value: "normal",
    label: "Normal",
    description: "Sesión sólida estándar",
    colorClass: "bg-info-soft text-info border-info/30",
  },
  {
    value: "pesado",
    label: "Pesado",
    description: "Más esfuerzo de lo habitual",
    colorClass: "bg-warning-soft text-warning border-warning/30",
  },
  {
    value: "agotado",
    label: "Agotado",
    description: "Fatiga alta, conviene recuperar",
    colorClass: "bg-danger-soft text-danger border-danger/30",
  },
];

export const RIR_OPTIONS = [0, 0.5, 1, 1.5, 2, 3, 4] as const;

export const SUPERSET_GROUPS = ["A", "B", "C", "D", "E", "F"] as const;

export const SET_PROTOCOL_LABELS: Record<SetProtocol, string> = {
  standard: "Series estándar",
  ladder_3_7: "Escalera 3-7 (15s entre peldaños)",
  amrap: "AMRAP (máximas reps limpias)",
  intervals: "Intervalos / HIIT",
};

export const SET_PROTOCOL_SHORT_LABELS: Record<SetProtocol, string> = {
  standard: "Estándar",
  ladder_3_7: "Escalera 3-7",
  amrap: "AMRAP",
  intervals: "Intervalos",
};

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
  7: "Domingo",
};

export const DAY_OF_WEEK_SHORT: Record<number, string> = {
  1: "Lun",
  2: "Mar",
  3: "Mié",
  4: "Jue",
  5: "Vie",
  6: "Sáb",
  7: "Dom",
};

export const DAY_OF_WEEK_ORDER = [1, 2, 3, 4, 5, 6, 7] as const;

export function getRirBadgeStyle(rir: number | null): string {
  if (rir === null || rir === undefined) {
    return "bg-surface-elevated text-text-secondary border-border";
  }
  if (rir <= 0.5) {
    return "bg-danger-soft text-danger border-danger/30";
  }
  if (rir <= 1.5) {
    return "bg-warning-soft text-warning border-warning/30";
  }
  if (rir <= 3) {
    return "bg-accent-soft text-accent border-accent/30";
  }
  return "bg-info-soft text-info border-info/30";
}

export function getFeelingLabel(feeling: OverallFeeling | null): string {
  if (!feeling) return "Sin registro";
  return FEELING_OPTIONS.find((item) => item.value === feeling)?.label ?? feeling;
}

export function getFeelingBadgeStyle(feeling: OverallFeeling | null): string {
  if (!feeling) return "bg-surface-elevated text-text-secondary border-border";
  return (
    FEELING_OPTIONS.find((item) => item.value === feeling)?.colorClass ??
    "bg-surface-elevated text-text-secondary border-border"
  );
}

import type {
  ExerciseModality,
  ExerciseRow,
  ExerciseTrackingType,
  OverallFeeling,
  SessionExerciseRow,
  SessionStatus,
  SessionType,
  TemplateExerciseRow,
  TrainingPhaseRow,
  TrainingProgramRow,
  UnitPreference,
  WorkoutSessionRow,
  WorkoutSetRow,
  WorkoutSetType,
  WorkoutTemplateRow,
} from "@/types/database";

export interface TrainingProgramWithPhases extends TrainingProgramRow {
  phases: TrainingPhaseRow[];
}

export interface ExerciseMediaAsset {
  exerciseId: string;
  provider: string;
  source: "local" | "cdn" | "cache" | "fallback";
  videoUrl: string | null;
  posterUrl: string | null;
  durationSeconds: number | null;
  externalId: string | null;
  slug: string | null;
  description?: string | null;
  instructions?: string[];
  commonMistakes?: string[];
}

export interface TemplateExerciseWithDetail extends TemplateExerciseRow {
  exercise: ExerciseRow;
}

export interface WorkoutTemplateWithExercises extends WorkoutTemplateRow {
  exercises: TemplateExerciseWithDetail[];
}

export interface PreviousSetSnapshot {
  sessionId: string;
  sessionDate: string;
  bodyweightKgSnapshot: number | null;
  setNumber: number;
  setType: WorkoutSetType;
  weightKg: number | null;
  addedWeightKg: number | null;
  assistedWeightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  distanceKm: number | null;
  rir: number | null;
  rpe: number | null;
}

export interface SessionExerciseWithDetail extends SessionExerciseRow {
  exercise: ExerciseRow;
  sets: WorkoutSetRow[];
  previousSets: PreviousSetSnapshot[];
}

export interface ActiveWorkoutSession extends WorkoutSessionRow {
  exercises: SessionExerciseWithDetail[];
}

export interface ActiveSessionDraft {
  session: ActiveWorkoutSession;
  updatedAt: string;
  dirty: boolean;
}

export type SyncMutationType =
  | "update_session"
  | "add_session_exercise"
  | "replace_session_exercise"
  | "delete_session_exercise"
  | "reorder_session_exercises"
  | "update_session_exercise"
  | "upsert_set"
  | "delete_set";

export interface SyncMutation {
  id: string;
  sessionId: string;
  type: SyncMutationType;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

export interface SessionSummaryItem {
  id: string;
  title: string;
  session_type: SessionType;
  started_at: string;
  ended_at: string | null;
  status: SessionStatus;
  overall_feeling: OverallFeeling | null;
  pre_energy_level: number | null;
  perceived_fatigue: number | null;
  total_sets: number;
  total_volume_kg: number;
  exercise_count: number;
}

export interface ExerciseHistoryPoint {
  sessionId: string;
  date: string;
  bestWeightKg: number;
  estimated1RmKg: number;
  totalVolumeKg: number;
  bestReps: number;
  avgRir: number | null;
  sets: WorkoutSetRow[];
}

export interface AnalyticsKpis {
  totalSessions: number;
  weeklyStreak: number;
  totalVolumeKg: number;
  effectiveSets: number;
  avgRir: number | null;
  totalMinutes: number;
  prCount: number;
}

export interface PersonalRecordRow {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: string;
  modality: ExerciseModality;
  trackingType: ExerciseTrackingType;
  maxWeightKg: number;
  bestSetVolumeKg: number;
  bestEstimated1RmKg: number;
  bestReps: number;
  achievedAt: string;
  unit: UnitPreference;
}

export interface MuscleVolumePoint {
  weekLabel: string;
  weekKey: string;
  muscle: string;
  effectiveSets: number;
  volumeKg: number;
}

export interface RirFatiguePoint {
  sessionId: string;
  date: string;
  label: string;
  avgRir: number | null;
  fatigue: number | null;
  energy: number | null;
  sleep: number | null;
  soreness: number | null;
  feeling: OverallFeeling | null;
}

export interface ExerciseProgressionSeriesPoint {
  date: string;
  label: string;
  maxWeightKg: number;
  estimated1RmKg: number;
  volumeKg: number;
}

export interface AnalyticsDashboardData {
  kpis: AnalyticsKpis;
  records: PersonalRecordRow[];
  muscleVolumes: MuscleVolumePoint[];
  rirFatigue: RirFatiguePoint[];
  exerciseProgressions: Record<
    string,
    {
      exerciseId: string;
      name: string;
      primaryMuscle: string;
      trackingType: ExerciseTrackingType;
      points: ExerciseProgressionSeriesPoint[];
    }
  >;
  overtrainingWarning: string | null;
  recentSessions: SessionSummaryItem[];
}

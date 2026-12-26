import type {
  ExerciseModality,
  OverallFeeling,
  SessionType,
  UnitPreference,
} from "@/types/database";

export interface ReportFilterOptions {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  modality: ExerciseModality | "all";
  includeWarmups: boolean;
  includeNotes: boolean;
}

export interface ReportModalityDistribution {
  modality: ExerciseModality;
  label: string;
  sets: number;
  percentage: number;
}

export interface ReportMilestoneRow {
  exerciseName: string;
  primaryMuscle: string;
  previousBestLabel: string;
  newBestLabel: string;
  estimated1RmKg: number;
  maxWeightKg: number;
  isPr: boolean;
}

export interface ReportSetLine {
  setNumber: number;
  setTypeLabel: string;
  loadLabel: string;
  workLabel: string;
  rirLabel: string;
}

export interface ReportExerciseBlock {
  exerciseName: string;
  modalityLabel: string;
  primaryMuscle: string;
  notes: string | null;
  sets: ReportSetLine[];
}

export interface ReportSessionEntry {
  id: string;
  dateLabel: string;
  title: string;
  sessionType: SessionType;
  sessionTypeLabel: string;
  durationMinutes: number;
  feeling: OverallFeeling | null;
  feelingLabel: string;
  preEnergy: number | null;
  perceivedFatigue: number | null;
  sleepQuality: number | null;
  notes: string | null;
  totalVolumeKg: number;
  effectiveSets: number;
  exercises: ReportExerciseBlock[];
}

export interface WorkoutReportData {
  athleteName: string;
  unit: UnitPreference;
  startDate: string;
  endDate: string;
  issuedAtLabel: string;
  filtersSummary: string;
  summary: {
    totalSessions: number;
    totalMinutes: number;
    totalVolumeKg: number;
    effectiveSets: number;
    avgRir: number | null;
    avgEnergy: number | null;
    avgFatigue: number | null;
    avgSleep: number | null;
    topFeelingLabel: string;
    modalityDistribution: ReportModalityDistribution[];
  };
  milestones: ReportMilestoneRow[];
  sessions: ReportSessionEntry[];
}

export const PRIVACY_POLICY_VERSION = "2026-12-v1";
export const PRIVACY_LAW_REFERENCE =
  "Ley N° 19.628 modificada por la Ley N° 21.719 (Chile)";

export type PrivacyConsentType =
  | "general_account"
  | "health_wellness_metrics"
  | "processing_block";

export const CONSENT_TYPE_LABELS: Record<PrivacyConsentType, string> = {
  general_account: "Cuenta y registro de entrenamientos",
  health_wellness_metrics: "Métricas físicas y de bienestar (peso, energía, fatiga, sueño)",
  processing_block: "Bloqueo temporal del tratamiento analítico",
};

export interface PortabilityExportInput {
  userId: string;
  email: string | null;
  profile: Record<string, unknown> | null;
  consentLogs: Record<string, unknown>[];
  customExercises: Record<string, unknown>[];
  trainingPrograms?: Record<string, unknown>[];
  trainingPhases?: Record<string, unknown>[];
  templates: Record<string, unknown>[];
  templateExercises: Record<string, unknown>[];
  sessions: Record<string, unknown>[];
  sessionExercises: Record<string, unknown>[];
  workoutSets: Record<string, unknown>[];
  exportedAt?: Date;
}

export function buildPortabilityPayload(input: PortabilityExportInput) {
  const exportedAt = (input.exportedAt ?? new Date()).toISOString();
  const trainingPrograms = input.trainingPrograms ?? [];
  const trainingPhases = input.trainingPhases ?? [];
  return {
    metadata: {
      schemaVersion: "1.1",
      application: "FuerzaLog",
      legalBasis: PRIVACY_LAW_REFERENCE,
      policyVersion: PRIVACY_POLICY_VERSION,
      purpose: "Ejercicio de Derechos de Acceso y Portabilidad (ARCOP)",
      exportedAt,
      format: "application/json",
    },
    account: {
      userId: input.userId,
      email: input.email,
    },
    profile: input.profile,
    privacyConsentLogs: input.consentLogs,
    data: {
      customExercises: input.customExercises,
      trainingPrograms,
      trainingPhases,
      workoutTemplates: input.templates,
      templateExercises: input.templateExercises,
      workoutSessions: input.sessions,
      sessionExercises: input.sessionExercises,
      workoutSets: input.workoutSets,
    },
    counts: {
      consentLogs: input.consentLogs.length,
      customExercises: input.customExercises.length,
      trainingPrograms: trainingPrograms.length,
      trainingPhases: trainingPhases.length,
      workoutTemplates: input.templates.length,
      templateExercises: input.templateExercises.length,
      workoutSessions: input.sessions.length,
      sessionExercises: input.sessionExercises.length,
      workoutSets: input.workoutSets.length,
    },
  };
}

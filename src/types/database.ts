export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UnitPreference = "kg" | "lb";
export type ThemePreference = "dark" | "light";
export type ExerciseModality =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "cable"
  | "free_weight"
  | "calisthenics_bodyweight"
  | "calisthenics_weighted"
  | "isometric_time"
  | "cardio_sport";

export type ExerciseTrackingType =
  | "weight_reps"
  | "bodyweight_reps"
  | "weighted_bodyweight_reps"
  | "assisted_bodyweight_reps"
  | "duration_only"
  | "distance_duration";

export type SessionType = "strength" | "calisthenics" | "hybrid" | "cardio_sport";
export type SessionStatus = "in_progress" | "completed";
export type OverallFeeling = "excelente" | "bien" | "normal" | "pesado" | "agotado";
export type WorkoutSetType = "warmup" | "working" | "dropset" | "failure";
export type MediaCacheStatus = "ready" | "missing" | "error";
export type SetProtocol = "standard" | "ladder_3_7" | "amrap" | "intervals";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          bodyweight_kg: number | null;
          preferred_unit: UnitPreference;
          default_rest_seconds: number;
          theme: ThemePreference;
          onboarding_completed: boolean;
          plan_tier: "free" | "pro" | "coach";
          privacy_policy_version?: string | null;
          privacy_consent_at?: string | null;
          health_data_consent?: boolean;
          health_data_consent_at?: string | null;
          data_processing_blocked?: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          bodyweight_kg?: number | null;
          preferred_unit?: UnitPreference;
          default_rest_seconds?: number;
          theme?: ThemePreference;
          onboarding_completed?: boolean;
          plan_tier?: "free" | "pro" | "coach";
          privacy_policy_version?: string | null;
          privacy_consent_at?: string | null;
          health_data_consent?: boolean;
          health_data_consent_at?: string | null;
          data_processing_blocked?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          bodyweight_kg?: number | null;
          preferred_unit?: UnitPreference;
          default_rest_seconds?: number;
          theme?: ThemePreference;
          onboarding_completed?: boolean;
          plan_tier?: "free" | "pro" | "coach";
          privacy_policy_version?: string | null;
          privacy_consent_at?: string | null;
          health_data_consent?: boolean;
          health_data_consent_at?: string | null;
          data_processing_blocked?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          user_id: string | null;
          name_es: string;
          canonical_name_en: string;
          aliases_es: string[];
          aliases_en: string[];
          modality: ExerciseModality;
          tracking_type: ExerciseTrackingType;
          primary_muscle: string;
          secondary_muscles: string[];
          equipment: string;
          execution_cues: string[];
          movekit_exercise_id: string | null;
          anatomy_reference_url: string | null;
          media_cache_json: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name_es: string;
          canonical_name_en: string;
          aliases_es?: string[];
          aliases_en?: string[];
          modality?: ExerciseModality;
          tracking_type?: ExerciseTrackingType;
          primary_muscle: string;
          secondary_muscles?: string[];
          equipment?: string;
          execution_cues?: string[];
          movekit_exercise_id?: string | null;
          anatomy_reference_url?: string | null;
          media_cache_json?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name_es?: string;
          canonical_name_en?: string;
          aliases_es?: string[];
          aliases_en?: string[];
          modality?: ExerciseModality;
          tracking_type?: ExerciseTrackingType;
          primary_muscle?: string;
          secondary_muscles?: string[];
          equipment?: string;
          execution_cues?: string[];
          movekit_exercise_id?: string | null;
          anatomy_reference_url?: string | null;
          media_cache_json?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      exercise_media_cache: {
        Row: {
          id: string;
          exercise_id: string;
          provider: string;
          external_id: string | null;
          slug: string | null;
          video_url: string | null;
          poster_url: string | null;
          duration_seconds: number | null;
          metadata_json: Json;
          status: MediaCacheStatus;
          fetched_at: string;
          expires_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          exercise_id: string;
          provider?: string;
          external_id?: string | null;
          slug?: string | null;
          video_url?: string | null;
          poster_url?: string | null;
          duration_seconds?: number | null;
          metadata_json?: Json;
          status?: MediaCacheStatus;
          fetched_at?: string;
          expires_at?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          exercise_id?: string;
          provider?: string;
          external_id?: string | null;
          slug?: string | null;
          video_url?: string | null;
          poster_url?: string | null;
          duration_seconds?: number | null;
          metadata_json?: Json;
          status?: MediaCacheStatus;
          fetched_at?: string;
          expires_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_media_cache_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      training_programs: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          start_date: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          start_date: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string | null;
          start_date?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      training_phases: {
        Row: {
          id: string;
          program_id: string;
          user_id: string;
          name: string;
          phase_order: number;
          duration_weeks: number;
          is_deload: boolean;
          focus: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          program_id: string;
          user_id: string;
          name: string;
          phase_order?: number;
          duration_weeks?: number;
          is_deload?: boolean;
          focus?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          program_id?: string;
          user_id?: string;
          name?: string;
          phase_order?: number;
          duration_weeks?: number;
          is_deload?: boolean;
          focus?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "training_phases_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "training_programs";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_templates: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          session_type: SessionType;
          estimated_duration_min: number | null;
          sort_order: number;
          is_archived: boolean;
          phase_id?: string | null;
          day_of_week?: number | null;
          warmup_notes?: string | null;
          safety_notes?: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          session_type?: SessionType;
          estimated_duration_min?: number | null;
          sort_order?: number;
          is_archived?: boolean;
          phase_id?: string | null;
          day_of_week?: number | null;
          warmup_notes?: string | null;
          safety_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string | null;
          session_type?: SessionType;
          estimated_duration_min?: number | null;
          sort_order?: number;
          is_archived?: boolean;
          phase_id?: string | null;
          day_of_week?: number | null;
          warmup_notes?: string | null;
          safety_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      template_exercises: {
        Row: {
          id: string;
          template_id: string;
          exercise_id: string;
          order_index: number;
          superset_group: string | null;
          target_sets: number;
          target_reps_min: number | null;
          target_reps_max: number | null;
          target_duration_seconds: number | null;
          target_rir: number | null;
          target_rest_seconds: number;
          target_weight_kg?: number | null;
          tempo?: string | null;
          set_protocol?: SetProtocol;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          template_id: string;
          exercise_id: string;
          order_index?: number;
          superset_group?: string | null;
          target_sets?: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_duration_seconds?: number | null;
          target_rir?: number | null;
          target_rest_seconds?: number;
          target_weight_kg?: number | null;
          tempo?: string | null;
          set_protocol?: SetProtocol;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          template_id?: string;
          exercise_id?: string;
          order_index?: number;
          superset_group?: string | null;
          target_sets?: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_duration_seconds?: number | null;
          target_rir?: number | null;
          target_rest_seconds?: number;
          target_weight_kg?: number | null;
          tempo?: string | null;
          set_protocol?: SetProtocol;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "template_exercises_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "workout_templates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "template_exercises_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sessions: {
        Row: {
          id: string;
          user_id: string;
          template_id: string | null;
          title: string;
          session_type: SessionType;
          started_at: string;
          ended_at: string | null;
          status: SessionStatus;
          bodyweight_kg_snapshot: number | null;
          pre_energy_level: number | null;
          perceived_fatigue: number | null;
          muscle_soreness: number | null;
          sleep_quality: number | null;
          overall_feeling: OverallFeeling | null;
          warmup_notes?: string | null;
          safety_notes?: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          template_id?: string | null;
          title: string;
          session_type?: SessionType;
          started_at?: string;
          ended_at?: string | null;
          status?: SessionStatus;
          bodyweight_kg_snapshot?: number | null;
          pre_energy_level?: number | null;
          perceived_fatigue?: number | null;
          muscle_soreness?: number | null;
          sleep_quality?: number | null;
          overall_feeling?: OverallFeeling | null;
          warmup_notes?: string | null;
          safety_notes?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          template_id?: string | null;
          title?: string;
          session_type?: SessionType;
          started_at?: string;
          ended_at?: string | null;
          status?: SessionStatus;
          bodyweight_kg_snapshot?: number | null;
          pre_energy_level?: number | null;
          perceived_fatigue?: number | null;
          muscle_soreness?: number | null;
          sleep_quality?: number | null;
          overall_feeling?: OverallFeeling | null;
          warmup_notes?: string | null;
          safety_notes?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sessions_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "workout_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      session_exercises: {
        Row: {
          id: string;
          session_id: string;
          exercise_id: string;
          order_index: number;
          superset_group: string | null;
          target_rest_seconds: number;
          target_reps_min: number | null;
          target_reps_max: number | null;
          target_rir: number | null;
          target_duration_seconds: number | null;
          target_weight_kg?: number | null;
          tempo?: string | null;
          set_protocol?: SetProtocol;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          exercise_id: string;
          order_index?: number;
          superset_group?: string | null;
          target_rest_seconds?: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_rir?: number | null;
          target_duration_seconds?: number | null;
          target_weight_kg?: number | null;
          tempo?: string | null;
          set_protocol?: SetProtocol;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          exercise_id?: string;
          order_index?: number;
          superset_group?: string | null;
          target_rest_seconds?: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_rir?: number | null;
          target_duration_seconds?: number | null;
          target_weight_kg?: number | null;
          tempo?: string | null;
          set_protocol?: SetProtocol;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_exercises_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_exercises_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sets: {
        Row: {
          id: string;
          session_exercise_id: string;
          set_number: number;
          set_type: WorkoutSetType;
          weight_kg: number | null;
          added_weight_kg: number | null;
          assisted_weight_kg: number | null;
          reps: number | null;
          duration_seconds: number | null;
          distance_km: number | null;
          rir: number | null;
          rpe: number | null;
          rest_seconds_actual: number | null;
          is_completed: boolean;
          completed_at: string | null;
          set_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_exercise_id: string;
          set_number: number;
          set_type?: WorkoutSetType;
          weight_kg?: number | null;
          added_weight_kg?: number | null;
          assisted_weight_kg?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          distance_km?: number | null;
          rir?: number | null;
          rpe?: number | null;
          rest_seconds_actual?: number | null;
          is_completed?: boolean;
          completed_at?: string | null;
          set_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_exercise_id?: string;
          set_number?: number;
          set_type?: WorkoutSetType;
          weight_kg?: number | null;
          added_weight_kg?: number | null;
          assisted_weight_kg?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          distance_km?: number | null;
          rir?: number | null;
          rpe?: number | null;
          rest_seconds_actual?: number | null;
          is_completed?: boolean;
          completed_at?: string | null;
          set_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sets_session_exercise_id_fkey";
            columns: ["session_exercise_id"];
            isOneToOne: false;
            referencedRelation: "session_exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      privacy_consent_logs: {
        Row: {
          id: string;
          user_id: string;
          consent_type: "general_account" | "health_wellness_metrics" | "processing_block";
          granted: boolean;
          policy_version: string;
          recorded_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          consent_type: "general_account" | "health_wellness_metrics" | "processing_block";
          granted: boolean;
          policy_version: string;
          recorded_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          consent_type?: "general_account" | "health_wellness_metrics" | "processing_block";
          granted?: boolean;
          policy_version?: string;
          recorded_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_last_exercise_sets: {
        Args: {
          p_exercise_id: string;
          p_exclude_session_id?: string | null;
        };
        Returns: {
          session_id: string;
          session_date: string;
          bodyweight_kg_snapshot: number | null;
          set_number: number;
          set_type: WorkoutSetType;
          weight_kg: number | null;
          added_weight_kg: number | null;
          assisted_weight_kg: number | null;
          reps: number | null;
          duration_seconds: number | null;
          distance_km: number | null;
          rir: number | null;
          rpe: number | null;
        }[];
      };
      delete_my_account: {
        Args: Record<string, never>;
        Returns: undefined;
      };
    };
    Enums: {
      unit_preference: UnitPreference;
      theme_preference: ThemePreference;
      exercise_modality: ExerciseModality;
      exercise_tracking_type: ExerciseTrackingType;
      session_type: SessionType;
      session_status: SessionStatus;
      overall_feeling: OverallFeeling;
      workout_set_type: WorkoutSetType;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type PrivacyConsentLogRow = Database["public"]["Tables"]["privacy_consent_logs"]["Row"];
export type ExerciseRow = Database["public"]["Tables"]["exercises"]["Row"];
export type ExerciseMediaCacheRow = Database["public"]["Tables"]["exercise_media_cache"]["Row"];
export type TrainingProgramRow = Database["public"]["Tables"]["training_programs"]["Row"];
export type TrainingPhaseRow = Database["public"]["Tables"]["training_phases"]["Row"];
export type WorkoutTemplateRow = Database["public"]["Tables"]["workout_templates"]["Row"];
export type TemplateExerciseRow = Database["public"]["Tables"]["template_exercises"]["Row"];
export type WorkoutSessionRow = Database["public"]["Tables"]["workout_sessions"]["Row"];
export type SessionExerciseRow = Database["public"]["Tables"]["session_exercises"]["Row"];
export type WorkoutSetRow = Database["public"]["Tables"]["workout_sets"]["Row"];

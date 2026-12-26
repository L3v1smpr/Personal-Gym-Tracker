-- ==============================================================================
-- FuerzaLog — Esquema Inicial Multi-Usuario (Supabase PostgreSQL + RLS)
-- Migración: 20261226000001_initial_schema.sql
-- ==============================================================================

-- Extensiones útiles
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ==============================================================================
-- Tipos ENUM
-- ==============================================================================
DO $$ BEGIN
  CREATE TYPE public.unit_preference AS ENUM ('kg', 'lb');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.theme_preference AS ENUM ('dark', 'light');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.exercise_modality AS ENUM (
    'barbell',
    'dumbbell',
    'machine',
    'cable',
    'free_weight',
    'calisthenics_bodyweight',
    'calisthenics_weighted',
    'isometric_time',
    'cardio_sport'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.exercise_tracking_type AS ENUM (
    'weight_reps',
    'bodyweight_reps',
    'weighted_bodyweight_reps',
    'assisted_bodyweight_reps',
    'duration_only',
    'distance_duration'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.session_type AS ENUM (
    'strength',
    'calisthenics',
    'hybrid',
    'cardio_sport'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.session_status AS ENUM (
    'in_progress',
    'completed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.overall_feeling AS ENUM (
    'excelente',
    'bien',
    'normal',
    'pesado',
    'agotado'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.workout_set_type AS ENUM (
    'warmup',
    'working',
    'dropset',
    'failure'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ==============================================================================
-- Funciones utilitarias de trigger
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- 1. profiles (1:1 con auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Atleta',
  bodyweight_kg numeric(5,2) CHECK (bodyweight_kg IS NULL OR (bodyweight_kg >= 20 AND bodyweight_kg <= 400)),
  preferred_unit public.unit_preference NOT NULL DEFAULT 'kg',
  default_rest_seconds integer NOT NULL DEFAULT 90 CHECK (default_rest_seconds >= 15 AND default_rest_seconds <= 600),
  theme public.theme_preference NOT NULL DEFAULT 'dark',
  onboarding_completed boolean NOT NULL DEFAULT false,
  plan_tier text NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'coach')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-creación del perfil cuando se registra un usuario en Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(split_part(NEW.email, '@', 1), ''),
      'Atleta'
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 2. exercises (catálogo global con user_id IS NULL + ejercicios por usuario)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name_es text NOT NULL,
  canonical_name_en text NOT NULL,
  aliases_es text[] NOT NULL DEFAULT '{}',
  aliases_en text[] NOT NULL DEFAULT '{}',
  modality public.exercise_modality NOT NULL DEFAULT 'free_weight',
  tracking_type public.exercise_tracking_type NOT NULL DEFAULT 'weight_reps',
  primary_muscle text NOT NULL,
  secondary_muscles text[] NOT NULL DEFAULT '{}',
  equipment text NOT NULL DEFAULT 'Ninguno',
  execution_cues text[] NOT NULL DEFAULT '{}',
  movekit_exercise_id text,
  anatomy_reference_url text CHECK (
    anatomy_reference_url IS NULL
    OR anatomy_reference_url = ''
    OR anatomy_reference_url ~* '^https?://'
  ),
  media_cache_json jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS exercises_global_name_es_idx
  ON public.exercises (name_es)
  WHERE user_id IS NULL;

CREATE INDEX IF NOT EXISTS exercises_user_id_idx ON public.exercises (user_id);
CREATE INDEX IF NOT EXISTS exercises_primary_muscle_idx ON public.exercises (primary_muscle);
CREATE INDEX IF NOT EXISTS exercises_modality_idx ON public.exercises (modality);
CREATE INDEX IF NOT EXISTS exercises_movekit_id_idx ON public.exercises (movekit_exercise_id);
CREATE INDEX IF NOT EXISTS exercises_name_es_trgm_idx ON public.exercises USING gin (name_es gin_trgm_ops);
CREATE INDEX IF NOT EXISTS exercises_canonical_en_trgm_idx ON public.exercises USING gin (canonical_name_en gin_trgm_ops);

DROP TRIGGER IF EXISTS trg_exercises_updated_at ON public.exercises;
CREATE TRIGGER trg_exercises_updated_at
  BEFORE UPDATE ON public.exercises
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==============================================================================
-- 3. exercise_media_cache (caché desacoplada por proveedor de animaciones)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.exercise_media_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'movekit',
  external_id text,
  slug text,
  video_url text,
  poster_url text,
  duration_seconds numeric(6,2),
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'missing', 'error')),
  fetched_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (exercise_id, provider)
);

CREATE INDEX IF NOT EXISTS exercise_media_cache_lookup_idx
  ON public.exercise_media_cache (exercise_id, provider);

DROP TRIGGER IF EXISTS trg_exercise_media_cache_updated_at ON public.exercise_media_cache;
CREATE TRIGGER trg_exercise_media_cache_updated_at
  BEFORE UPDATE ON public.exercise_media_cache
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==============================================================================
-- 4. workout_templates y template_exercises
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.workout_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  session_type public.session_type NOT NULL DEFAULT 'strength',
  estimated_duration_min integer CHECK (estimated_duration_min IS NULL OR (estimated_duration_min >= 5 AND estimated_duration_min <= 300)),
  sort_order integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS workout_templates_user_idx
  ON public.workout_templates (user_id, is_archived, sort_order);

DROP TRIGGER IF EXISTS trg_workout_templates_updated_at ON public.workout_templates;
CREATE TRIGGER trg_workout_templates_updated_at
  BEFORE UPDATE ON public.workout_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.template_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.workout_templates(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  order_index integer NOT NULL DEFAULT 0,
  superset_group text CHECK (superset_group IS NULL OR superset_group ~ '^[A-Z]$'),
  target_sets integer NOT NULL DEFAULT 3 CHECK (target_sets >= 1 AND target_sets <= 30),
  target_reps_min integer CHECK (target_reps_min IS NULL OR (target_reps_min >= 1 AND target_reps_min <= 500)),
  target_reps_max integer CHECK (target_reps_max IS NULL OR (target_reps_max >= 1 AND target_reps_max <= 500)),
  target_duration_seconds integer CHECK (target_duration_seconds IS NULL OR target_duration_seconds >= 5),
  target_rir numeric(3,1) CHECK (target_rir IS NULL OR (target_rir >= 0 AND target_rir <= 5 AND mod(target_rir * 2, 1) = 0)),
  target_rest_seconds integer NOT NULL DEFAULT 90 CHECK (target_rest_seconds >= 10 AND target_rest_seconds <= 600),
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CHECK (target_reps_min IS NULL OR target_reps_max IS NULL OR target_reps_max >= target_reps_min)
);

CREATE INDEX IF NOT EXISTS template_exercises_template_order_idx
  ON public.template_exercises (template_id, order_index);

-- ==============================================================================
-- 5. workout_sessions (contexto físico y sensaciones)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id uuid REFERENCES public.workout_templates(id) ON DELETE SET NULL,
  title text NOT NULL,
  session_type public.session_type NOT NULL DEFAULT 'strength',
  started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  ended_at timestamptz,
  status public.session_status NOT NULL DEFAULT 'in_progress',
  bodyweight_kg_snapshot numeric(5,2) CHECK (bodyweight_kg_snapshot IS NULL OR (bodyweight_kg_snapshot >= 20 AND bodyweight_kg_snapshot <= 400)),
  pre_energy_level smallint CHECK (pre_energy_level IS NULL OR (pre_energy_level BETWEEN 1 AND 5)),
  perceived_fatigue smallint CHECK (perceived_fatigue IS NULL OR (perceived_fatigue BETWEEN 1 AND 5)),
  muscle_soreness smallint CHECK (muscle_soreness IS NULL OR (muscle_soreness BETWEEN 1 AND 5)),
  sleep_quality smallint CHECK (sleep_quality IS NULL OR (sleep_quality BETWEEN 1 AND 5)),
  overall_feeling public.overall_feeling,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS workout_sessions_user_started_idx
  ON public.workout_sessions (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS workout_sessions_user_status_idx
  ON public.workout_sessions (user_id, status);

DROP TRIGGER IF EXISTS trg_workout_sessions_updated_at ON public.workout_sessions;
CREATE TRIGGER trg_workout_sessions_updated_at
  BEFORE UPDATE ON public.workout_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==============================================================================
-- 6. session_exercises
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.session_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  order_index integer NOT NULL DEFAULT 0,
  superset_group text CHECK (superset_group IS NULL OR superset_group ~ '^[A-Z]$'),
  target_rest_seconds integer NOT NULL DEFAULT 90 CHECK (target_rest_seconds >= 10 AND target_rest_seconds <= 600),
  target_reps_min integer CHECK (target_reps_min IS NULL OR target_reps_min >= 1),
  target_reps_max integer CHECK (target_reps_max IS NULL OR target_reps_max >= 1),
  target_rir numeric(3,1) CHECK (target_rir IS NULL OR (target_rir >= 0 AND target_rir <= 5 AND mod(target_rir * 2, 1) = 0)),
  target_duration_seconds integer CHECK (target_duration_seconds IS NULL OR target_duration_seconds >= 5),
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS session_exercises_session_order_idx
  ON public.session_exercises (session_id, order_index);
CREATE INDEX IF NOT EXISTS session_exercises_exercise_idx
  ON public.session_exercises (exercise_id);

-- ==============================================================================
-- 7. workout_sets
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_exercise_id uuid NOT NULL REFERENCES public.session_exercises(id) ON DELETE CASCADE,
  set_number integer NOT NULL CHECK (set_number >= 1 AND set_number <= 100),
  set_type public.workout_set_type NOT NULL DEFAULT 'working',
  weight_kg numeric(7,2) CHECK (weight_kg IS NULL OR (weight_kg >= 0 AND weight_kg <= 1500)),
  added_weight_kg numeric(7,2) CHECK (added_weight_kg IS NULL OR (added_weight_kg >= 0 AND added_weight_kg <= 500)),
  assisted_weight_kg numeric(7,2) CHECK (assisted_weight_kg IS NULL OR (assisted_weight_kg >= 0 AND assisted_weight_kg <= 300)),
  reps integer CHECK (reps IS NULL OR (reps >= 0 AND reps <= 2000)),
  duration_seconds integer CHECK (duration_seconds IS NULL OR (duration_seconds >= 0 AND duration_seconds <= 86400)),
  distance_km numeric(7,3) CHECK (distance_km IS NULL OR (distance_km >= 0 AND distance_km <= 500)),
  rir numeric(3,1) CHECK (rir IS NULL OR (rir >= 0 AND rir <= 5 AND mod(rir * 2, 1) = 0)),
  rpe numeric(3,1) CHECK (rpe IS NULL OR (rpe >= 1 AND rpe <= 10 AND mod(rpe * 2, 1) = 0)),
  rest_seconds_actual integer CHECK (rest_seconds_actual IS NULL OR (rest_seconds_actual >= 0 AND rest_seconds_actual <= 3600)),
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  set_notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS workout_sets_session_exercise_idx
  ON public.workout_sets (session_exercise_id, set_number);
CREATE INDEX IF NOT EXISTS workout_sets_completed_idx
  ON public.workout_sets (is_completed, completed_at DESC);

DROP TRIGGER IF EXISTS trg_workout_sets_updated_at ON public.workout_sets;
CREATE TRIGGER trg_workout_sets_updated_at
  BEFORE UPDATE ON public.workout_sets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==============================================================================
-- Row Level Security (RLS) estricto en todas las tablas
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_media_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;

-- profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- exercises (globales legibles por todos los usuarios autenticados; CRUD solo propios)
DROP POLICY IF EXISTS "exercises_select_visible" ON public.exercises;
CREATE POLICY "exercises_select_visible" ON public.exercises
  FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "exercises_insert_own" ON public.exercises;
CREATE POLICY "exercises_insert_own" ON public.exercises
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "exercises_update_own" ON public.exercises;
CREATE POLICY "exercises_update_own" ON public.exercises
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "exercises_delete_own" ON public.exercises;
CREATE POLICY "exercises_delete_own" ON public.exercises
  FOR DELETE USING (auth.uid() = user_id);

-- exercise_media_cache
DROP POLICY IF EXISTS "media_cache_select_visible" ON public.exercise_media_cache;
CREATE POLICY "media_cache_select_visible" ON public.exercise_media_cache
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.exercises e
      WHERE e.id = exercise_media_cache.exercise_id
        AND (e.user_id IS NULL OR e.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "media_cache_insert_own" ON public.exercise_media_cache;
CREATE POLICY "media_cache_insert_own" ON public.exercise_media_cache
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.exercises e
      WHERE e.id = exercise_media_cache.exercise_id
        AND e.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "media_cache_update_own" ON public.exercise_media_cache;
CREATE POLICY "media_cache_update_own" ON public.exercise_media_cache
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.exercises e
      WHERE e.id = exercise_media_cache.exercise_id
        AND e.user_id = auth.uid()
    )
  );

-- workout_templates
DROP POLICY IF EXISTS "templates_all_own" ON public.workout_templates;
CREATE POLICY "templates_all_own" ON public.workout_templates
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- template_exercises
DROP POLICY IF EXISTS "template_exercises_all_own" ON public.template_exercises;
CREATE POLICY "template_exercises_all_own" ON public.template_exercises
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_templates t
      WHERE t.id = template_exercises.template_id
        AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_templates t
      WHERE t.id = template_exercises.template_id
        AND t.user_id = auth.uid()
    )
  );

-- workout_sessions
DROP POLICY IF EXISTS "sessions_all_own" ON public.workout_sessions;
CREATE POLICY "sessions_all_own" ON public.workout_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- session_exercises
DROP POLICY IF EXISTS "session_exercises_all_own" ON public.session_exercises;
CREATE POLICY "session_exercises_all_own" ON public.session_exercises
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.workout_sessions s
      WHERE s.id = session_exercises.session_id
        AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_sessions s
      WHERE s.id = session_exercises.session_id
        AND s.user_id = auth.uid()
    )
  );

-- workout_sets
DROP POLICY IF EXISTS "workout_sets_all_own" ON public.workout_sets;
CREATE POLICY "workout_sets_all_own" ON public.workout_sets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.session_exercises se
      JOIN public.workout_sessions s ON s.id = se.session_id
      WHERE se.id = workout_sets.session_exercise_id
        AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.session_exercises se
      JOIN public.workout_sessions s ON s.id = se.session_id
      WHERE se.id = workout_sets.session_exercise_id
        AND s.user_id = auth.uid()
    )
  );

-- ==============================================================================
-- RPC: Últimas series completadas de un ejercicio para sobrecarga progresiva
-- SECURITY INVOKER garantiza respeto estricto de RLS.
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_last_exercise_sets(
  p_exercise_id uuid,
  p_exclude_session_id uuid DEFAULT NULL
)
RETURNS TABLE (
  session_id uuid,
  session_date timestamptz,
  bodyweight_kg_snapshot numeric,
  set_number integer,
  set_type public.workout_set_type,
  weight_kg numeric,
  added_weight_kg numeric,
  assisted_weight_kg numeric,
  reps integer,
  duration_seconds integer,
  distance_km numeric,
  rir numeric,
  rpe numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH last_session AS (
    SELECT se.id AS session_exercise_id, s.id AS session_id, s.started_at, s.bodyweight_kg_snapshot
    FROM public.session_exercises se
    JOIN public.workout_sessions s ON s.id = se.session_id
    WHERE s.user_id = auth.uid()
      AND s.status = 'completed'
      AND se.exercise_id = p_exercise_id
      AND (p_exclude_session_id IS NULL OR s.id <> p_exclude_session_id)
      AND EXISTS (
        SELECT 1 FROM public.workout_sets ws
        WHERE ws.session_exercise_id = se.id AND ws.is_completed = true
      )
    ORDER BY s.started_at DESC
    LIMIT 1
  )
  SELECT
    ls.session_id,
    ls.started_at AS session_date,
    ls.bodyweight_kg_snapshot,
    ws.set_number,
    ws.set_type,
    ws.weight_kg,
    ws.added_weight_kg,
    ws.assisted_weight_kg,
    ws.reps,
    ws.duration_seconds,
    ws.distance_km,
    ws.rir,
    ws.rpe
  FROM last_session ls
  JOIN public.workout_sets ws ON ws.session_exercise_id = ls.session_exercise_id
  WHERE ws.is_completed = true
  ORDER BY ws.set_number ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_last_exercise_sets(uuid, uuid) TO authenticated;

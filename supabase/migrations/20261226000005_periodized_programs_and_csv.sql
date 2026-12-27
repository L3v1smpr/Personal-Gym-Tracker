-- ==============================================================================
-- FuerzaLog — Planificación por Fases, Calendario Automático y Campos CSV
-- Migración: 20261226000005_periodized_programs_and_csv.sql
--
-- Idempotente: puede ejecutarse de forma segura sobre una base ya inicializada.
-- Cumplimiento Ley N° 19.628 / Ley N° 21.719 (Chile): RLS estricto y cascada.
-- ==============================================================================

-- 1. Programas / Ciclos de entrenamiento del usuario
CREATE TABLE IF NOT EXISTS public.training_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  start_date date NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 2. Fases / Bloques (mesociclos) dentro de cada programa
CREATE TABLE IF NOT EXISTS public.training_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.training_programs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  phase_order integer NOT NULL DEFAULT 0,
  duration_weeks integer NOT NULL DEFAULT 4 CHECK (duration_weeks >= 1 AND duration_weeks <= 52),
  is_deload boolean NOT NULL DEFAULT false,
  focus text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- 3. Extender plantillas de rutinas con fase, día de la semana y pautas del día
ALTER TABLE public.workout_templates
  ADD COLUMN IF NOT EXISTS phase_id uuid REFERENCES public.training_phases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS day_of_week smallint,
  ADD COLUMN IF NOT EXISTS warmup_notes text,
  ADD COLUMN IF NOT EXISTS safety_notes text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'workout_templates_day_of_week_check'
  ) THEN
    ALTER TABLE public.workout_templates
      ADD CONSTRAINT workout_templates_day_of_week_check
      CHECK (day_of_week IS NULL OR (day_of_week >= 1 AND day_of_week <= 7));
  END IF;
END $$;

-- 4. Extender ejercicios de plantilla con carga/lastre objetivo, tempo y protocolo
ALTER TABLE public.template_exercises
  ADD COLUMN IF NOT EXISTS target_weight_kg numeric(6,2),
  ADD COLUMN IF NOT EXISTS tempo text,
  ADD COLUMN IF NOT EXISTS set_protocol text NOT NULL DEFAULT 'standard';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'template_exercises_set_protocol_check'
  ) THEN
    ALTER TABLE public.template_exercises
      ADD CONSTRAINT template_exercises_set_protocol_check
      CHECK (set_protocol IN ('standard', 'ladder_3_7', 'amrap', 'intervals'));
  END IF;
END $$;

-- 5. Extender sesiones activas y ejercicios de sesión para ejecutar la prescripción completa
ALTER TABLE public.workout_sessions
  ADD COLUMN IF NOT EXISTS warmup_notes text,
  ADD COLUMN IF NOT EXISTS safety_notes text;

ALTER TABLE public.session_exercises
  ADD COLUMN IF NOT EXISTS target_weight_kg numeric(6,2),
  ADD COLUMN IF NOT EXISTS tempo text,
  ADD COLUMN IF NOT EXISTS set_protocol text NOT NULL DEFAULT 'standard';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'session_exercises_set_protocol_check'
  ) THEN
    ALTER TABLE public.session_exercises
      ADD CONSTRAINT session_exercises_set_protocol_check
      CHECK (set_protocol IN ('standard', 'ladder_3_7', 'amrap', 'intervals'));
  END IF;
END $$;

-- 6. Índices de rendimiento
CREATE INDEX IF NOT EXISTS idx_training_programs_user_active
  ON public.training_programs (user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_training_phases_program_order
  ON public.training_phases (program_id, phase_order);

CREATE INDEX IF NOT EXISTS idx_workout_templates_phase_day
  ON public.workout_templates (phase_id, day_of_week);

-- 7. Triggers de updated_at
DROP TRIGGER IF EXISTS trg_training_programs_updated_at ON public.training_programs;
CREATE TRIGGER trg_training_programs_updated_at
  BEFORE UPDATE ON public.training_programs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_training_phases_updated_at ON public.training_phases;
CREATE TRIGGER trg_training_phases_updated_at
  BEFORE UPDATE ON public.training_phases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Row Level Security (RLS) estricto por usuario
ALTER TABLE public.training_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_phases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "training_programs_select_own" ON public.training_programs;
CREATE POLICY "training_programs_select_own" ON public.training_programs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_programs_insert_own" ON public.training_programs;
CREATE POLICY "training_programs_insert_own" ON public.training_programs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_programs_update_own" ON public.training_programs;
CREATE POLICY "training_programs_update_own" ON public.training_programs
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_programs_delete_own" ON public.training_programs;
CREATE POLICY "training_programs_delete_own" ON public.training_programs
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_phases_select_own" ON public.training_phases;
CREATE POLICY "training_phases_select_own" ON public.training_phases
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_phases_insert_own" ON public.training_phases;
CREATE POLICY "training_phases_insert_own" ON public.training_phases
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_phases_update_own" ON public.training_phases;
CREATE POLICY "training_phases_update_own" ON public.training_phases
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "training_phases_delete_own" ON public.training_phases;
CREATE POLICY "training_phases_delete_own" ON public.training_phases
  FOR DELETE USING (auth.uid() = user_id);

-- 9. Permisos explícitos al rol authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_programs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_phases TO authenticated;

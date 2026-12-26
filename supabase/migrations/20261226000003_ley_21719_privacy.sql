-- ==============================================================================
-- FuerzaLog — Cumplimiento de Protección de Datos Personales
-- Marco: Ley N° 19.628 modificada por la Ley N° 21.719 (Chile)
-- Migración: 20261226000003_ley_21719_privacy.sql
--
-- Idempotente: puede ejecutarse de forma segura sobre una base ya inicializada.
-- ==============================================================================

-- 1. Columnas de consentimiento y control de tratamiento en profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS privacy_policy_version text,
  ADD COLUMN IF NOT EXISTS privacy_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS health_data_consent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS health_data_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS data_processing_blocked boolean NOT NULL DEFAULT false;

-- 2. Bitácora auditable de consentimientos (evidencia exigida por la ley)
CREATE TABLE IF NOT EXISTS public.privacy_consent_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (
    consent_type IN (
      'general_account',
      'health_wellness_metrics',
      'processing_block'
    )
  ),
  granted boolean NOT NULL,
  policy_version text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS privacy_consent_logs_user_recorded_idx
  ON public.privacy_consent_logs (user_id, recorded_at DESC);

ALTER TABLE public.privacy_consent_logs ENABLE ROW LEVEL SECURITY;

-- RLS estricto: el titular puede consultar y registrar sus decisiones,
-- pero no alterar ni borrar registros históricos (se eliminan en cascada al suprimir la cuenta).
DROP POLICY IF EXISTS "privacy_logs_select_own" ON public.privacy_consent_logs;
CREATE POLICY "privacy_logs_select_own" ON public.privacy_consent_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "privacy_logs_insert_own" ON public.privacy_consent_logs;
CREATE POLICY "privacy_logs_insert_own" ON public.privacy_consent_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT ON public.privacy_consent_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.exercise_media_cache TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_templates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.template_exercises TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.session_exercises TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sets TO authenticated;

-- 3. Actualizar handle_new_user() para persistir consentimientos del registro
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_catalog
AS $$
DECLARE
  v_meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_display_name text;
  v_policy_version text;
  v_privacy_consent_at timestamptz;
  v_health_consent boolean;
  v_health_consent_at timestamptz;
BEGIN
  v_display_name := COALESCE(
    NULLIF(trim(v_meta ->> 'display_name'), ''),
    NULLIF(trim(v_meta ->> 'full_name'), ''),
    'Atleta'
  );

  v_policy_version := NULLIF(trim(v_meta ->> 'privacy_policy_version'), '');

  BEGIN
    IF NULLIF(trim(v_meta ->> 'privacy_consent_at'), '') IS NOT NULL THEN
      v_privacy_consent_at := (v_meta ->> 'privacy_consent_at')::timestamptz;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_privacy_consent_at := NULL;
  END;

  v_health_consent := lower(COALESCE(v_meta ->> 'health_data_consent', 'false')) = 'true';

  BEGIN
    IF v_health_consent AND NULLIF(trim(v_meta ->> 'health_data_consent_at'), '') IS NOT NULL THEN
      v_health_consent_at := (v_meta ->> 'health_data_consent_at')::timestamptz;
    ELSIF v_health_consent THEN
      v_health_consent_at := timezone('utc', now());
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_health_consent_at := timezone('utc', now());
  END;

  INSERT INTO public.profiles (
    id,
    display_name,
    privacy_policy_version,
    privacy_consent_at,
    health_data_consent,
    health_data_consent_at
  )
  VALUES (
    NEW.id,
    v_display_name,
    v_policy_version,
    v_privacy_consent_at,
    v_health_consent,
    v_health_consent_at
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_policy_version IS NOT NULL AND v_privacy_consent_at IS NOT NULL THEN
    BEGIN
      INSERT INTO public.privacy_consent_logs (
        user_id,
        consent_type,
        granted,
        policy_version,
        recorded_at
      )
      VALUES (
        NEW.id,
        'general_account',
        true,
        v_policy_version,
        v_privacy_consent_at
      );

      INSERT INTO public.privacy_consent_logs (
        user_id,
        consent_type,
        granted,
        policy_version,
        recorded_at
      )
      VALUES (
        NEW.id,
        'health_wellness_metrics',
        v_health_consent,
        v_policy_version,
        COALESCE(v_health_consent_at, v_privacy_consent_at)
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'FuerzaLog: no se pudo registrar privacy_consent_logs para %: %', NEW.id, SQLERRM;
    END;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. RPC para Derecho de Supresión / Cancelación total de la cuenta y datos asociados
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  -- Elimina el usuario en auth.users; todas las tablas públicas tienen ON DELETE CASCADE.
  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { ExerciseModality, ExerciseRow, WorkoutSetRow } from "@/types/database";
import { calculateEpley1RM, getEffectiveLoadKg } from "@/lib/training/metrics";
import {
  buildWorkoutReportData,
  type ReportSourceSession,
} from "@/lib/pdf/build-report-data";

export const runtime = "nodejs";

const reportRequestSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  modality: z
    .enum([
      "all",
      "barbell",
      "dumbbell",
      "machine",
      "cable",
      "free_weight",
      "calisthenics_bodyweight",
      "calisthenics_weighted",
      "isometric_time",
      "cardio_sport",
    ])
    .default("all"),
  includeWarmups: z.boolean().default(false),
  includeNotes: z.boolean().default(true),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no está configurado." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Filtros de reporte inválidos." },
      { status: 400 }
    );
  }

  const filters = parsed.data;
  if (filters.startDate > filters.endDate) {
    return NextResponse.json(
      { error: "La fecha inicial debe ser anterior o igual a la fecha final." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const startIso = `${filters.startDate}T00:00:00.000Z`;
  const endIso = `${filters.endDate}T23:59:59.999Z`;

  const { data: sessions, error: sError } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .gte("started_at", startIso)
    .lte("started_at", endIso)
    .order("started_at", { ascending: true });

  if (sError) {
    return NextResponse.json(
      { error: "No se pudieron cargar las sesiones." },
      { status: 500 }
    );
  }

  const sessionsList = sessions ?? [];
  const sessionIds = sessionsList.map((s) => s.id);

  const { data: sessionExercises } = sessionIds.length
    ? await supabase
        .from("session_exercises")
        .select("*, exercise:exercises(*)")
        .in("session_id", sessionIds)
        .order("order_index", { ascending: true })
    : { data: [] };

  const seIds = (sessionExercises ?? []).map((se) => se.id);
  const { data: sets } = seIds.length
    ? await supabase
        .from("workout_sets")
        .select("*")
        .in("session_exercise_id", seIds)
        .eq("is_completed", true)
        .order("set_number", { ascending: true })
    : { data: [] as WorkoutSetRow[] };

  const setsBySe = new Map<string, WorkoutSetRow[]>();
  for (const s of sets ?? []) {
    const list = setsBySe.get(s.session_exercise_id) ?? [];
    list.push(s);
    setsBySe.set(s.session_exercise_id, list);
  }

  const itemsBySession = new Map<string, ReportSourceSession["items"]>();
  const exerciseIdsInRange = new Set<string>();

  for (const se of sessionExercises ?? []) {
    const ex = se.exercise as unknown as ExerciseRow | null;
    if (!ex) continue;
    exerciseIdsInRange.add(ex.id);
    const list = itemsBySession.get(se.session_id) ?? [];
    list.push({
      exercise: ex,
      notes: se.notes,
      sets: setsBySe.get(se.id) ?? [],
    });
    itemsBySession.set(se.session_id, list);
  }

  // Comparar contra marcas previas al rango para detectar verdaderos PRs del período
  const priorBest: Record<string, { maxWeightKg: number; estimated1RmKg: number }> = {};
  if (exerciseIdsInRange.size > 0) {
    const { data: priorSes } = await supabase
      .from("session_exercises")
      .select(
        "id, exercise_id, exercise:exercises(tracking_type), session:workout_sessions!inner(user_id, status, started_at, bodyweight_kg_snapshot)"
      )
      .in("exercise_id", Array.from(exerciseIdsInRange))
      .eq("session.user_id", user.id)
      .eq("session.status", "completed")
      .lt("session.started_at", startIso);

    const priorSeIds = (priorSes ?? []).map((p) => p.id);
    if (priorSeIds.length > 0) {
      const { data: priorSets } = await supabase
        .from("workout_sets")
        .select("*")
        .in("session_exercise_id", priorSeIds)
        .eq("is_completed", true)
        .neq("set_type", "warmup");

      const metaBySe = new Map<
        string,
        { exerciseId: string; trackingType: ExerciseRow["tracking_type"]; bw: number | null }
      >();
      for (const p of priorSes ?? []) {
        const ex = p.exercise as unknown as { tracking_type: ExerciseRow["tracking_type"] } | null;
        const ses = p.session as unknown as { bodyweight_kg_snapshot: number | null } | null;
        if (!ex) continue;
        metaBySe.set(p.id, {
          exerciseId: p.exercise_id,
          trackingType: ex.tracking_type,
          bw: ses?.bodyweight_kg_snapshot ?? profile?.bodyweight_kg ?? null,
        });
      }

      for (const ps of priorSets ?? []) {
        const meta = metaBySe.get(ps.session_exercise_id);
        if (!meta) continue;
        const load = getEffectiveLoadKg(meta.trackingType, ps, meta.bw);
        const e1rm = calculateEpley1RM(load, ps.reps ?? 0);
        const prev = priorBest[meta.exerciseId] ?? { maxWeightKg: 0, estimated1RmKg: 0 };
        priorBest[meta.exerciseId] = {
          maxWeightKg: Math.max(prev.maxWeightKg, load),
          estimated1RmKg: Math.max(prev.estimated1RmKg, e1rm),
        };
      }
    }
  }

  const report = buildWorkoutReportData({
    athleteName: profile?.display_name ?? user.email?.split("@")[0] ?? "Atleta",
    unit: profile?.preferred_unit ?? "kg",
    fallbackBodyweightKg: profile?.bodyweight_kg ?? null,
    filters: {
      startDate: filters.startDate,
      endDate: filters.endDate,
      modality: filters.modality as ExerciseModality | "all",
      includeWarmups: filters.includeWarmups,
      includeNotes: filters.includeNotes,
    },
    sessionsInRange: sessionsList.map((session) => ({
      session,
      items: itemsBySession.get(session.id) ?? [],
    })),
    priorExerciseBest1Rm: priorBest,
  });

  return NextResponse.json(report, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { buildPortabilityPayload } from "@/lib/privacy/constants";
import { getIsoDateString } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase no está configurado." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const [profileRes, customExRes, templatesRes, sessionsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("exercises").select("*").eq("user_id", user.id),
    supabase.from("workout_templates").select("*").eq("user_id", user.id),
    supabase.from("workout_sessions").select("*").eq("user_id", user.id),
  ]);

  // Tolerante si la migración 20261226000003 aún no se ejecuta
  const logsRes = await supabase
    .from("privacy_consent_logs")
    .select("*")
    .eq("user_id", user.id)
    .order("recorded_at", { ascending: false });

  // Tolerante si la migración 20261226000005 aún no se ejecuta
  const [programsRes, phasesRes] = await Promise.all([
    supabase
      .from("training_programs")
      .select("*")
      .eq("user_id", user.id)
      .order("start_date", { ascending: false }),
    supabase
      .from("training_phases")
      .select("*")
      .eq("user_id", user.id)
      .order("phase_order", { ascending: true }),
  ]);

  const templates = templatesRes.data ?? [];
  const sessions = sessionsRes.data ?? [];
  const templateIds = templates.map((t) => t.id);
  const sessionIds = sessions.map((s) => s.id);

  const [tplExRes, sesExRes] = await Promise.all([
    templateIds.length > 0
      ? supabase.from("template_exercises").select("*").in("template_id", templateIds)
      : Promise.resolve({ data: [] }),
    sessionIds.length > 0
      ? supabase.from("session_exercises").select("*").in("session_id", sessionIds)
      : Promise.resolve({ data: [] }),
  ]);

  const sessionExercises = sesExRes.data ?? [];
  const seIds = sessionExercises.map((se) => se.id);

  const setsRes =
    seIds.length > 0
      ? await supabase.from("workout_sets").select("*").in("session_exercise_id", seIds)
      : { data: [] };

  const payload = buildPortabilityPayload({
    userId: user.id,
    email: user.email ?? null,
    profile: (profileRes.data as Record<string, unknown> | null) ?? null,
    consentLogs: logsRes.error
      ? []
      : ((logsRes.data ?? []) as unknown as Record<string, unknown>[]),
    customExercises: (customExRes.data ?? []) as unknown as Record<string, unknown>[],
    trainingPrograms: programsRes.error
      ? []
      : ((programsRes.data ?? []) as unknown as Record<string, unknown>[]),
    trainingPhases: phasesRes.error
      ? []
      : ((phasesRes.data ?? []) as unknown as Record<string, unknown>[]),
    templates: templates as unknown as Record<string, unknown>[],
    templateExercises: (tplExRes.data ?? []) as unknown as Record<string, unknown>[],
    sessions: sessions as unknown as Record<string, unknown>[],
    sessionExercises: sessionExercises as unknown as Record<string, unknown>[],
    workoutSets: (setsRes.data ?? []) as unknown as Record<string, unknown>[],
  });

  const filename = `fuerzalog-mis-datos-${getIsoDateString(new Date())}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

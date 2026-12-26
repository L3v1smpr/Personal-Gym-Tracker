import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy/constants";

export const runtime = "nodejs";

const consentUpdateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_health_consent"),
    granted: z.boolean(),
    wipeHealthMetrics: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("set_processing_block"),
    blocked: z.boolean(),
  }),
]);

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

  const parsed = consentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Solicitud de privacidad inválida." },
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

  const nowIso = new Date().toISOString();

  if (parsed.data.action === "set_health_consent") {
    const { granted, wipeHealthMetrics } = parsed.data;

    const { error: updateErr } = await supabase
      .from("profiles")
      .update({
        health_data_consent: granted,
        health_data_consent_at: nowIso,
        privacy_policy_version: PRIVACY_POLICY_VERSION,
        ...( !granted && wipeHealthMetrics ? { bodyweight_kg: null } : {} ),
      })
      .eq("id", user.id);

    if (updateErr) {
      return NextResponse.json(
        {
          error:
            "Aún falta aplicar la migración SQL de privacidad (20261226000003_ley_21719_privacy.sql) en Supabase.",
        },
        { status: 409 }
      );
    }

    if (!granted && wipeHealthMetrics) {
      await supabase
        .from("workout_sessions")
        .update({
          bodyweight_kg_snapshot: null,
          pre_energy_level: null,
          perceived_fatigue: null,
          muscle_soreness: null,
          sleep_quality: null,
          overall_feeling: null,
        })
        .eq("user_id", user.id);
    }

    const { data: logRow } = await supabase
      .from("privacy_consent_logs")
      .insert({
        user_id: user.id,
        consent_type: "health_wellness_metrics",
        granted,
        policy_version: PRIVACY_POLICY_VERSION,
        recorded_at: nowIso,
      })
      .select("*")
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      health_data_consent: granted,
      health_data_consent_at: nowIso,
      log: logRow ?? null,
    });
  }

  // set_processing_block
  const { blocked } = parsed.data;
  const { error: blockErr } = await supabase
    .from("profiles")
    .update({ data_processing_blocked: blocked })
    .eq("id", user.id);

  if (blockErr) {
    return NextResponse.json(
      {
        error:
          "Aún falta aplicar la migración SQL de privacidad (20261226000003_ley_21719_privacy.sql) en Supabase.",
      },
      { status: 409 }
    );
  }

  const { data: logRow } = await supabase
    .from("privacy_consent_logs")
    .insert({
      user_id: user.id,
      consent_type: "processing_block",
      granted: blocked,
      policy_version: PRIVACY_POLICY_VERSION,
      recorded_at: nowIso,
    })
    .select("*")
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    data_processing_blocked: blocked,
    log: logRow ?? null,
  });
}

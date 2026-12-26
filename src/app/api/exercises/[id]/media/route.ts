import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getExerciseMediaProvider } from "@/services/media";
import { buildFallbackMediaAsset } from "@/services/media/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json(
      { error: "Identificador de ejercicio inválido." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(buildFallbackMediaAsset(id), {
      headers: { "Cache-Control": "private, max-age=300" },
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const { data: exercise, error } = await supabase
    .from("exercises")
    .select("id, canonical_name_en, aliases_en, movekit_exercise_id")
    .eq("id", id)
    .maybeSingle();

  if (error || !exercise) {
    return NextResponse.json(
      { error: "Ejercicio no encontrado." },
      { status: 404 }
    );
  }

  const provider = getExerciseMediaProvider();
  const asset = await provider.resolve({
    id: exercise.id,
    canonicalNameEn: exercise.canonical_name_en,
    aliasesEn: exercise.aliases_en ?? [],
    movekitExerciseId: exercise.movekit_exercise_id,
  });

  return NextResponse.json(asset, {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { getExerciseMediaProvider } from "@/services/media";

export const runtime = "nodejs";

const batchSchema = z.object({
  exerciseIds: z.array(z.string().uuid()).min(1).max(100),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = batchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Debes enviar una lista válida de exerciseIds." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({}, { status: 200 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const { data: exercises, error } = await supabase
    .from("exercises")
    .select("id, canonical_name_en, aliases_en, movekit_exercise_id")
    .in("id", parsed.data.exerciseIds);

  if (error || !exercises) {
    return NextResponse.json(
      { error: "No se pudieron resolver los medios." },
      { status: 500 }
    );
  }

  const provider = getExerciseMediaProvider();
  const result = await provider.resolveBatch(
    exercises.map((ex) => ({
      id: ex.id,
      canonicalNameEn: ex.canonical_name_en,
      aliasesEn: ex.aliases_en ?? [],
      movekitExerciseId: ex.movekit_exercise_id,
    }))
  );

  return NextResponse.json(result, {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}

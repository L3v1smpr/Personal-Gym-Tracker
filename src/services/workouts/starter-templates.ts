import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, SessionType } from "@/types/database";

interface StarterTemplateSpec {
  name: string;
  description: string;
  session_type: SessionType;
  estimated_duration_min: number;
  exercises: {
    name_es: string;
    target_sets: number;
    target_reps_min: number | null;
    target_reps_max: number | null;
    target_duration_seconds?: number | null;
    target_rir: number;
    target_rest_seconds: number;
    superset_group?: string | null;
  }[];
}

const STARTER_TEMPLATES: StarterTemplateSpec[] = [
  {
    name: "Empuje (Pecho, Hombro y Tríceps)",
    description: "Sesión base enfocada en press horizontal, vertical y aislamiento con MoveKit 3D.",
    session_type: "strength",
    estimated_duration_min: 60,
    exercises: [
      { name_es: "Press de Banca con Barra", target_sets: 4, target_reps_min: 6, target_reps_max: 8, target_rir: 2, target_rest_seconds: 150 },
      { name_es: "Press de Hombros Sentado con Mancuernas", target_sets: 3, target_reps_min: 8, target_reps_max: 10, target_rir: 2, target_rest_seconds: 120 },
      { name_es: "Aperturas de Pecho en Máquina (Pec Deck)", target_sets: 3, target_reps_min: 10, target_reps_max: 15, target_rir: 1, target_rest_seconds: 75 },
      { name_es: "Elevaciones Laterales con Mancuernas", target_sets: 3, target_reps_min: 12, target_reps_max: 15, target_rir: 1, target_rest_seconds: 60, superset_group: "A" },
      { name_es: "Rompecráneos Declinado con Mancuernas", target_sets: 3, target_reps_min: 10, target_reps_max: 12, target_rir: 1.5, target_rest_seconds: 75, superset_group: "A" },
    ],
  },
  {
    name: "Tirón (Espalda y Bíceps)",
    description: "Combinación de tracción vertical, horizontal y trabajo de bíceps.",
    session_type: "strength",
    estimated_duration_min: 60,
    exercises: [
      { name_es: "Jalón en Máquina", target_sets: 4, target_reps_min: 8, target_reps_max: 12, target_rir: 2, target_rest_seconds: 120 },
      { name_es: "Remo de Pie en Polea", target_sets: 4, target_reps_min: 10, target_reps_max: 12, target_rir: 1.5, target_rest_seconds: 90 },
      { name_es: "Face Pull en Polea", target_sets: 3, target_reps_min: 12, target_reps_max: 15, target_rir: 2, target_rest_seconds: 60 },
      { name_es: "Curl Predicador con Barra Z", target_sets: 3, target_reps_min: 8, target_reps_max: 12, target_rir: 1, target_rest_seconds: 75 },
      { name_es: "Curl Martillo con Mancuernas", target_sets: 2, target_reps_min: 10, target_reps_max: 12, target_rir: 1, target_rest_seconds: 60 },
    ],
  },
  {
    name: "Pierna y Glúteo",
    description: "Dominante de rodilla y cadera con estabilidad unilateral y gemelos.",
    session_type: "strength",
    estimated_duration_min: 65,
    exercises: [
      { name_es: "Sentadilla Goblet con Mancuerna", target_sets: 4, target_reps_min: 8, target_reps_max: 12, target_rir: 2, target_rest_seconds: 120 },
      { name_es: "Hip Thrust con Barra", target_sets: 4, target_reps_min: 8, target_reps_max: 10, target_rir: 1.5, target_rest_seconds: 120 },
      { name_es: "Peso Muerto Rumano a Una Pierna", target_sets: 3, target_reps_min: 10, target_reps_max: 12, target_rir: 2, target_rest_seconds: 90 },
      { name_es: "Swing con Pesa Rusa", target_sets: 3, target_reps_min: 12, target_reps_max: 15, target_rir: 2, target_rest_seconds: 75 },
      { name_es: "Elevación de Talón a Una Pierna", target_sets: 3, target_reps_min: 12, target_reps_max: 15, target_rir: 1, target_rest_seconds: 60 },
    ],
  },
  {
    name: "Calistenia y Core",
    description: "Dominadas, fondos, flexiones e isométricos de abdomen y zona lumbar.",
    session_type: "calisthenics",
    estimated_duration_min: 50,
    exercises: [
      { name_es: "Dominadas Lastradas", target_sets: 4, target_reps_min: 5, target_reps_max: 8, target_rir: 2, target_rest_seconds: 150 },
      { name_es: "Fondos en Paralelas Lastrados", target_sets: 4, target_reps_min: 6, target_reps_max: 10, target_rir: 2, target_rest_seconds: 120 },
      { name_es: "Flexiones de Brazos (Lagartijas)", target_sets: 3, target_reps_min: 12, target_reps_max: 20, target_rir: 1.5, target_rest_seconds: 75 },
      { name_es: "Plancha Abdominal Isométrica", target_sets: 3, target_reps_min: null, target_reps_max: null, target_duration_seconds: 60, target_rir: 1, target_rest_seconds: 60 },
      { name_es: "Superman Lumbar", target_sets: 3, target_reps_min: 12, target_reps_max: 15, target_rir: 2, target_rest_seconds: 45 },
    ],
  },
];

export async function createStarterTemplates(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<number> {
  const { data: allExercises, error: exError } = await supabase
    .from("exercises")
    .select("id, name_es")
    .is("user_id", null);

  if (exError || !allExercises || allExercises.length === 0) {
    throw new Error("No se pudieron cargar los ejercicios base del catálogo.");
  }

  const byName = new Map(allExercises.map((e) => [e.name_es, e.id]));
  let created = 0;

  for (let i = 0; i < STARTER_TEMPLATES.length; i += 1) {
    const spec = STARTER_TEMPLATES[i];
    const { data: template, error: tplError } = await supabase
      .from("workout_templates")
      .insert({
        user_id: userId,
        name: spec.name,
        description: spec.description,
        session_type: spec.session_type,
        estimated_duration_min: spec.estimated_duration_min,
        sort_order: i,
      })
      .select("id")
      .single();

    if (tplError || !template) {
      continue;
    }

    const rows = spec.exercises
      .map((item, idx) => {
        const exerciseId = byName.get(item.name_es);
        if (!exerciseId) return null;
        return {
          template_id: template.id,
          exercise_id: exerciseId,
          order_index: idx,
          superset_group: item.superset_group ?? null,
          target_sets: item.target_sets,
          target_reps_min: item.target_reps_min,
          target_reps_max: item.target_reps_max,
          target_duration_seconds: item.target_duration_seconds ?? null,
          target_rir: item.target_rir,
          target_rest_seconds: item.target_rest_seconds,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (rows.length > 0) {
      await supabase.from("template_exercises").insert(rows);
    }
    created += 1;
  }

  return created;
}

import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateEpley1RM,
  calculateWeeklyStreak,
  formatPreviousSetSummary,
  getEffectiveLoadKg,
  getSetVolumeKg,
  kgToUnit,
  rirToRpe,
  rpeToRir,
  unitToKg,
} from "../src/lib/training/metrics";
import { filterExercisesBilingual } from "../src/services/workouts/exercises";
import { computeAnalyticsFromSessions } from "../src/services/workouts/analytics";
import type { ExerciseRow, WorkoutSessionRow, WorkoutSetRow } from "../src/types/database";

test("calculateEpley1RM calcula 1RM correctamente y maneja 1 rep y cap de 15", () => {
  assert.equal(calculateEpley1RM(100, 1), 100);
  assert.equal(calculateEpley1RM(100, 10), 133.3);
  assert.equal(calculateEpley1RM(60, 20), 90); // tope 15 reps -> 60 * 1.5
  assert.equal(calculateEpley1RM(0, 8), 0);
});

test("getEffectiveLoadKg y getSetVolumeKg soportan pesas y calistenia libre/lastrada/asistida", () => {
  assert.equal(
    getEffectiveLoadKg(
      "weight_reps",
      { weight_kg: 80, added_weight_kg: null, assisted_weight_kg: null },
      75
    ),
    80
  );
  assert.equal(
    getEffectiveLoadKg(
      "bodyweight_reps",
      { weight_kg: null, added_weight_kg: null, assisted_weight_kg: null },
      75
    ),
    75
  );
  assert.equal(
    getEffectiveLoadKg(
      "weighted_bodyweight_reps",
      { weight_kg: null, added_weight_kg: 15, assisted_weight_kg: null },
      75
    ),
    90
  );
  assert.equal(
    getSetVolumeKg(
      "weighted_bodyweight_reps",
      { weight_kg: null, added_weight_kg: 15, assisted_weight_kg: null, reps: 8 },
      75
    ),
    720
  );
  assert.equal(
    getEffectiveLoadKg(
      "assisted_bodyweight_reps",
      { weight_kg: null, added_weight_kg: null, assisted_weight_kg: 20 },
      75
    ),
    55
  );
  assert.equal(
    getSetVolumeKg(
      "duration_only",
      { weight_kg: 0, added_weight_kg: 0, assisted_weight_kg: 0, reps: 0 },
      75
    ),
    0
  );
});

test("conversiones kg/lb y mapeo RIR <-> RPE", () => {
  const lb = kgToUnit(100, "lb");
  assert.ok(lb > 220 && lb < 221);
  assert.ok(Math.abs(unitToKg(lb, "lb") - 100) < 0.01);

  assert.equal(rirToRpe(0), 10);
  assert.equal(rirToRpe(1.5), 8.5);
  assert.equal(rirToRpe(2), 8);
  assert.equal(rpeToRir(8.5), 1.5);
  assert.equal(rpeToRir(10), 0);
});

test("formatPreviousSetSummary muestra calistenia lastrada con carga total", () => {
  const label = formatPreviousSetSummary(
    {
      sessionId: "s1",
      sessionDate: "2026-12-20T10:00:00Z",
      bodyweightKgSnapshot: 75,
      setNumber: 1,
      setType: "working",
      weightKg: null,
      addedWeightKg: 10,
      assistedWeightKg: null,
      reps: 8,
      durationSeconds: null,
      distanceKm: null,
      rir: 1.5,
      rpe: 8.5,
    },
    "weighted_bodyweight_reps",
    "kg"
  );
  assert.equal(label, "+10 kg × 8 (85 kg total) @ RIR 1.5");
});

test("calculateWeeklyStreak cuenta semanas consecutivas correctamente", () => {
  const now = new Date("2026-12-26T12:00:00Z"); // Semana 52
  const streak = calculateWeeklyStreak(
    [
      "2026-12-23T10:00:00Z", // S52
      "2026-12-16T10:00:00Z", // S51
      "2026-12-09T10:00:00Z", // S50
      "2026-11-20T10:00:00Z", // Hueco
    ],
    now
  );
  assert.equal(streak, 3);
});

test("filterExercisesBilingual encuentra por alias en inglés y español sin acentos", () => {
  const sample: ExerciseRow[] = [
    {
      id: "1",
      user_id: null,
      name_es: "Hip Thrust con Barra",
      canonical_name_en: "Barbell Hip Thrust",
      aliases_es: ["empuje de cadera"],
      aliases_en: ["glute bridge"],
      modality: "barbell",
      tracking_type: "weight_reps",
      primary_muscle: "Glúteos",
      secondary_muscles: ["Isquiotibiales"],
      equipment: "Barra olímpica",
      execution_cues: [],
      movekit_exercise_id: "barbell-hip-thrust",
      anatomy_reference_url: null,
      media_cache_json: null,
      created_at: "",
      updated_at: "",
    },
  ];
  assert.equal(filterExercisesBilingual(sample, { query: "glute" }).length, 1);
  assert.equal(filterExercisesBilingual(sample, { query: "gluteos" }).length, 1);
  assert.equal(filterExercisesBilingual(sample, { query: "cadera" }).length, 1);
  assert.equal(filterExercisesBilingual(sample, { query: "bench" }).length, 0);
});

test("computeAnalyticsFromSessions detecta PRs, volumen y alerta de sobreentrenamiento", () => {
  const ex: ExerciseRow = {
    id: "ex-1",
    user_id: null,
    name_es: "Sentadilla Goblet",
    canonical_name_en: "Dumbbell Goblet Squat",
    aliases_es: [],
    aliases_en: [],
    modality: "dumbbell",
    tracking_type: "weight_reps",
    primary_muscle: "Cuádriceps",
    secondary_muscles: ["Glúteos"],
    equipment: "Mancuerna",
    execution_cues: [],
    movekit_exercise_id: "dumbbell-goblet-squat",
    anatomy_reference_url: null,
    media_cache_json: null,
    created_at: "",
    updated_at: "",
  };

  const makeSession = (
    id: string,
    date: string,
    fatigue: number,
    rir: number,
    weight: number
  ): { session: WorkoutSessionRow; items: { exercise: ExerciseRow; sets: WorkoutSetRow[] }[] } => ({
    session: {
      id,
      user_id: "u1",
      template_id: null,
      title: "Pierna",
      session_type: "strength",
      started_at: date,
      ended_at: new Date(new Date(date).getTime() + 60 * 60000).toISOString(),
      status: "completed",
      bodyweight_kg_snapshot: 78,
      pre_energy_level: 3,
      perceived_fatigue: fatigue,
      muscle_soreness: 4,
      sleep_quality: 3,
      overall_feeling: "pesado",
      notes: null,
      created_at: date,
      updated_at: date,
    },
    items: [
      {
        exercise: ex,
        sets: [
          {
            id: `${id}-s1`,
            session_exercise_id: `${id}-se1`,
            set_number: 1,
            set_type: "working",
            weight_kg: weight,
            added_weight_kg: null,
            assisted_weight_kg: null,
            reps: 10,
            duration_seconds: null,
            distance_km: null,
            rir,
            rpe: 10 - rir,
            rest_seconds_actual: 90,
            is_completed: true,
            completed_at: date,
            set_notes: null,
            created_at: date,
            updated_at: date,
          },
        ],
      },
    ],
  });

  const result = computeAnalyticsFromSessions(
    [
      makeSession("s1", "2026-12-20T10:00:00Z", 4, 1, 30),
      makeSession("s2", "2026-12-24T10:00:00Z", 5, 0.5, 35),
    ],
    "kg",
    78,
    "30d",
    new Date("2026-12-26T12:00:00Z")
  );

  assert.equal(result.kpis.totalSessions, 2);
  assert.equal(result.kpis.totalVolumeKg, 650);
  assert.equal(result.records[0].maxWeightKg, 35);
  assert.ok(result.overtrainingWarning !== null);
});

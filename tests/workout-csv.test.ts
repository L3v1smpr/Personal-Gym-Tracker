import test from "node:test";
import assert from "node:assert/strict";
import {
  detectCsvDelimiter,
  generateSampleCsvTemplate,
  parseDelimitedRows,
  parseDurationToSeconds,
  parseRirValue,
  parseSupersetGroup,
  parseWorkoutCsv,
} from "../src/lib/csv/workout-csv";
import type { ExerciseRow } from "../src/types/database";

const SAMPLE_CATALOG: ExerciseRow[] = [
  {
    id: "ex-bench",
    user_id: null,
    name_es: "Press banca con barra",
    canonical_name_en: "Barbell Bench Press",
    aliases_es: ["press de banca", "banca plana"],
    aliases_en: ["flat bench press"],
    modality: "barbell",
    tracking_type: "weight_reps",
    primary_muscle: "Pecho",
    secondary_muscles: ["Tríceps", "Hombros"],
    equipment: "Barra",
    execution_cues: [],
    movekit_exercise_id: null,
    anatomy_reference_url: null,
    media_cache_json: null,
    created_at: "2026-12-26T00:00:00Z",
    updated_at: "2026-12-26T00:00:00Z",
  },
  {
    id: "ex-pullup",
    user_id: null,
    name_es: "Dominadas",
    canonical_name_en: "Pull-Up",
    aliases_es: ["dominada prona"],
    aliases_en: ["pullups"],
    modality: "calisthenics_bodyweight",
    tracking_type: "bodyweight_reps",
    primary_muscle: "Espalda",
    secondary_muscles: ["Bíceps"],
    equipment: "Barra",
    execution_cues: [],
    movekit_exercise_id: null,
    anatomy_reference_url: null,
    media_cache_json: null,
    created_at: "2026-12-26T00:00:00Z",
    updated_at: "2026-12-26T00:00:00Z",
  },
  {
    id: "ex-pushup",
    user_id: null,
    name_es: "Flexiones",
    canonical_name_en: "Push-Up",
    aliases_es: ["lagartijas"],
    aliases_en: ["pushups"],
    modality: "calisthenics_bodyweight",
    tracking_type: "bodyweight_reps",
    primary_muscle: "Pecho",
    secondary_muscles: ["Tríceps"],
    equipment: "Peso corporal",
    execution_cues: [],
    movekit_exercise_id: null,
    anatomy_reference_url: null,
    media_cache_json: null,
    created_at: "2026-12-26T00:00:00Z",
    updated_at: "2026-12-26T00:00:00Z",
  },
];

test("detecta delimitadores coma, punto y coma y tabulador con BOM UTF-8", () => {
  assert.equal(detectCsvDelimiter("\uFEFFrutina;ejercicio;series"), ";");
  assert.equal(detectCsvDelimiter("rutina,ejercicio,series"), ",");
  assert.equal(detectCsvDelimiter("rutina\tejercicio\tseries"), "\t");

  const rows = parseDelimitedRows(
    '\uFEFFrutina;ejercicio;notas\r\n"Torso A";"Press banca con barra";"Bajada lenta;\ncontrolada"\r\n'
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[1][2], "Bajada lenta;\ncontrolada");
});

test("normaliza duraciones, superseries y RIR con formatos en español", () => {
  assert.equal(parseDurationToSeconds("90s"), 90);
  assert.equal(parseDurationToSeconds("2,5 min"), 150);
  assert.equal(parseDurationToSeconds("45 min"), 2700);
  assert.equal(parseDurationToSeconds("1:30"), 90);

  assert.equal(parseSupersetGroup("A1"), "A");
  assert.equal(parseSupersetGroup("SS1"), "A");
  assert.equal(parseSupersetGroup("SS2"), "B");
  assert.equal(parseSupersetGroup("B2"), "B");
  assert.equal(parseSupersetGroup("-"), null);

  assert.equal(parseRirValue("1,5"), 1.5);
  assert.equal(parseRirValue("2-3"), 2.5);
  assert.equal(parseRirValue("RIR 2"), 2);
});

test("parseWorkoutCsv empareja alias bilingües, coma decimal, Escalera 3-7 y nuevos ejercicios", () => {
  const csv = [
    "\uFEFFrutina;fase;dia;ejercicio;superserie;series;reps;duracion_seg;peso_objetivo_kg;tempo;rir;descanso_seg;notas",
    "Torso Ejemplo;Fase 1;Lunes;banca plana;A1;4;6-8;;62,5;3-1-1;2;2,5 min;Pausa abajo",
    "Torso Ejemplo;Fase 1;Lunes;Lagartijas;A2;1;3-7;;+5;2-0-1;1,5;90s;Escalera",
    "Torso Ejemplo;Fase 1;Lunes;Ejercicio Inventado Demo;;3;;45s;;;;60s;Isométrico",
  ].join("\n");

  const result = parseWorkoutCsv(csv, SAMPLE_CATALOG, 90);
  assert.equal(result.errors.length, 0);
  assert.equal(result.delimiter, ";");
  assert.equal(result.routines.length, 1);

  const routine = result.routines[0];
  assert.equal(routine.phaseName, "Fase 1");
  assert.equal(routine.day_of_week, 1);
  assert.equal(routine.exercises.length, 3);

  const bench = routine.exercises[0];
  assert.equal(bench.match.kind, "alias");
  assert.equal(bench.match.exercise?.id, "ex-bench");
  assert.equal(bench.superset_group, "A");
  assert.equal(bench.target_weight_kg, 62.5);
  assert.equal(bench.tempo, "3-1-1");
  assert.equal(bench.target_rest_seconds, 150);

  const pushup = routine.exercises[1];
  assert.equal(pushup.match.kind, "alias");
  assert.equal(pushup.set_protocol, "ladder_3_7");
  assert.equal(pushup.target_reps_min, 3);
  assert.equal(pushup.target_reps_max, 7);
  assert.equal(pushup.target_weight_kg, 5);
  assert.equal(pushup.superset_group, "A");

  const custom = routine.exercises[2];
  assert.equal(custom.match.kind, "unmatched");
  assert.equal(custom.target_duration_seconds, 45);
  assert.equal(custom.inferred.tracking_type, "duration_only");
  assert.equal(result.stats.unmatchedCount, 1);
});

test("plantillas CSV neutras de ejemplo hacen round-trip sin errores", () => {
  for (const variant of ["basic", "advanced"] as const) {
    const csv = generateSampleCsvTemplate(variant, ";");
    const result = parseWorkoutCsv(csv, SAMPLE_CATALOG, 90);
    assert.equal(result.errors.length, 0);
    assert.ok(result.routines.length >= 2);
    assert.ok(result.stats.exerciseCount >= 4);
  }
});

test("parseWorkoutCsv reporta error claro si faltan columnas obligatorias", () => {
  const result = parseWorkoutCsv("dia;series;reps\nLunes;3;10", SAMPLE_CATALOG);
  assert.equal(result.errors.length, 2);
  assert.equal(result.routines.length, 0);
});

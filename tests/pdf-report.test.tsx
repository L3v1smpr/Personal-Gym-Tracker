import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { buildWorkoutReportData } from "../src/lib/pdf/build-report-data";
import { WorkoutReportDocument } from "../src/lib/pdf/workout-report-document";

test("WorkoutReportDocument genera un PDF vectorial válido en español con caracteres acentuados", async () => {
  const data = buildWorkoutReportData({
    athleteName: "Atleta Demostración",
    unit: "kg",
    fallbackBodyweightKg: 76,
    filters: {
      startDate: "2026-12-01",
      endDate: "2026-12-26",
      modality: "all",
      includeWarmups: true,
      includeNotes: true,
    },
    issuedAt: new Date("2026-12-26T18:00:00Z"),
    priorExerciseBest1Rm: {
      "ex-1": { maxWeightKg: 75, estimated1RmKg: 95 },
    },
    sessionsInRange: [
      {
        session: {
          id: "ses-1",
          user_id: "u1",
          template_id: null,
          title: "Empuje y Calistenia Lastrada",
          session_type: "hybrid",
          started_at: "2026-12-22T15:00:00Z",
          ended_at: "2026-12-22T16:10:00Z",
          status: "completed",
          bodyweight_kg_snapshot: 76,
          pre_energy_level: 4,
          perceived_fatigue: 3,
          muscle_soreness: 2,
          sleep_quality: 4,
          overall_feeling: "excelente",
          notes: "Muy buena técnica en la transición y sensación de control.",
          created_at: "2026-12-22T15:00:00Z",
          updated_at: "2026-12-22T16:10:00Z",
        },
        items: [
          {
            exercise: {
              id: "ex-1",
              user_id: null,
              name_es: "Press de Hombros Sentado con Mancuernas",
              canonical_name_en: "Dumbbell Seated Overhead Press",
              aliases_es: [],
              aliases_en: [],
              modality: "dumbbell",
              tracking_type: "weight_reps",
              primary_muscle: "Hombros",
              secondary_muscles: ["Tríceps"],
              equipment: "Mancuernas y banco",
              execution_cues: [],
              movekit_exercise_id: "dumbbell-seated-overhead-press",
              anatomy_reference_url: null,
              media_cache_json: null,
              created_at: "",
              updated_at: "",
            },
            notes: "Control excéntrico de 2 segundos.",
            sets: [
              {
                id: "set-1",
                session_exercise_id: "se-1",
                set_number: 1,
                set_type: "working",
                weight_kg: 80,
                added_weight_kg: null,
                assisted_weight_kg: null,
                reps: 8,
                duration_seconds: null,
                distance_km: null,
                rir: 1.5,
                rpe: 8.5,
                rest_seconds_actual: 120,
                is_completed: true,
                completed_at: "2026-12-22T15:20:00Z",
                set_notes: null,
                created_at: "",
                updated_at: "",
              },
            ],
          },
          {
            exercise: {
              id: "ex-2",
              user_id: null,
              name_es: "Dominadas Lastradas",
              canonical_name_en: "Weighted Pull Ups",
              aliases_es: [],
              aliases_en: [],
              modality: "calisthenics_weighted",
              tracking_type: "weighted_bodyweight_reps",
              primary_muscle: "Espalda",
              secondary_muscles: ["Bíceps"],
              equipment: "Barra de dominadas",
              execution_cues: [],
              movekit_exercise_id: "weighted-pull-ups",
              anatomy_reference_url: null,
              media_cache_json: null,
              created_at: "",
              updated_at: "",
            },
            notes: null,
            sets: [
              {
                id: "set-2",
                session_exercise_id: "se-2",
                set_number: 1,
                set_type: "working",
                weight_kg: null,
                added_weight_kg: 15,
                assisted_weight_kg: null,
                reps: 6,
                duration_seconds: null,
                distance_km: null,
                rir: 2,
                rpe: 8,
                rest_seconds_actual: 150,
                is_completed: true,
                completed_at: "2026-12-22T15:40:00Z",
                set_notes: null,
                created_at: "",
                updated_at: "",
              },
            ],
          },
        ],
      },
    ],
  });

  assert.equal(data.summary.totalSessions, 1);
  assert.equal(data.summary.effectiveSets, 2);
  assert.equal(data.milestones.some((m) => m.isPr), true);

  const buffer = await renderToBuffer(
    React.createElement(WorkoutReportDocument, { data }) as never
  );
  assert.ok(buffer.length > 2000, `PDF demasiado pequeño: ${buffer.length} bytes`);
  assert.equal(buffer.subarray(0, 5).toString("utf8"), "%PDF-");
});

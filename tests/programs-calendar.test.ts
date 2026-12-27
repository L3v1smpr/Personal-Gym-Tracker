import test from "node:test";
import assert from "node:assert/strict";
import {
  buildLadderReps,
  computeProgramSchedule,
  getEffectiveRestSecondsForSet,
} from "../src/lib/training/programs";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "../src/types/workout";

function makeProgram(): TrainingProgramWithPhases {
  return {
    id: "prog-1",
    user_id: "user-1",
    name: "Ciclo Base de Ejemplo",
    description: null,
    start_date: "2026-12-28",
    is_active: true,
    created_at: "2026-12-26T00:00:00Z",
    updated_at: "2026-12-26T00:00:00Z",
    phases: [
      {
        id: "phase-1",
        program_id: "prog-1",
        user_id: "user-1",
        name: "Fase 1 · Base",
        phase_order: 0,
        duration_weeks: 4,
        is_deload: false,
        focus: "Técnica y volumen base",
        created_at: "2026-12-26T00:00:00Z",
        updated_at: "2026-12-26T00:00:00Z",
      },
      {
        id: "phase-2",
        program_id: "prog-1",
        user_id: "user-1",
        name: "Fase 2 · Descarga",
        phase_order: 1,
        duration_weeks: 1,
        is_deload: true,
        focus: "Recuperación articular",
        created_at: "2026-12-26T00:00:00Z",
        updated_at: "2026-12-26T00:00:00Z",
      },
      {
        id: "phase-3",
        program_id: "prog-1",
        user_id: "user-1",
        name: "Fase 3 · Consolidación",
        phase_order: 2,
        duration_weeks: 4,
        is_deload: false,
        focus: "Fuerza y calidad",
        created_at: "2026-12-26T00:00:00Z",
        updated_at: "2026-12-26T00:00:00Z",
      },
    ],
  };
}

function makeTemplate(
  id: string,
  name: string,
  phaseId: string | null,
  dayOfWeek: number | null
): WorkoutTemplateWithExercises {
  return {
    id,
    user_id: "user-1",
    name,
    description: null,
    session_type: "strength",
    estimated_duration_min: 50,
    sort_order: 0,
    is_archived: false,
    phase_id: phaseId,
    day_of_week: dayOfWeek,
    warmup_notes: null,
    safety_notes: null,
    created_at: "2026-12-26T00:00:00Z",
    updated_at: "2026-12-26T00:00:00Z",
    exercises: [],
  };
}

test("computeProgramSchedule calcula ciclo próximo y fechas exactas por fase", () => {
  const schedule = computeProgramSchedule(makeProgram(), [], "2026-12-27");
  assert.equal(schedule.cycleStatus, "upcoming");
  assert.equal(schedule.daysUntilStart, 1);
  assert.equal(schedule.totalWeeks, 9);
  assert.equal(schedule.phases[0].startDate, "2026-12-28");
  assert.equal(schedule.phases[0].endDate, "2027-01-24");
  assert.equal(schedule.phases[1].startDate, "2027-01-25");
  assert.equal(schedule.phases[1].endDate, "2027-01-31");
  assert.equal(schedule.phases[2].startDate, "2027-02-01");
  assert.equal(schedule.phases[2].endDate, "2027-02-28");
  assert.equal(schedule.nextPhase?.phase.id, "phase-1");
});

test("computeProgramSchedule detecta fase activa, cambio próximo y rutina del día", () => {
  const templates = [
    makeTemplate("tpl-mon", "Torso A", "phase-1", 1),
    makeTemplate("tpl-wed", "Pierna B", "phase-1", 3),
    makeTemplate("tpl-deload", "Descarga A", "phase-2", 1),
  ];

  // Domingo 2027-01-24 es el último día de la semana 4 (Fase 1)
  const endOfPhase1 = computeProgramSchedule(makeProgram(), templates, "2027-01-24");
  assert.equal(endOfPhase1.cycleStatus, "active");
  assert.equal(endOfPhase1.currentWeekNumber, 4);
  assert.equal(endOfPhase1.activePhase?.phase.id, "phase-1");
  assert.equal(endOfPhase1.nextPhase?.phase.id, "phase-2");
  assert.equal(endOfPhase1.phaseChangeDate, "2027-01-25");
  assert.equal(endOfPhase1.daysUntilPhaseChange, 1);
  assert.equal(endOfPhase1.todayTemplates.length, 0);

  // Lunes 2027-01-25 entra automáticamente en Fase 2 (Descarga)
  const startOfDeload = computeProgramSchedule(makeProgram(), templates, "2027-01-25");
  assert.equal(startOfDeload.currentWeekNumber, 5);
  assert.equal(startOfDeload.activePhase?.phase.id, "phase-2");
  assert.equal(startOfDeload.activePhase?.phase.is_deload, true);
  assert.equal(startOfDeload.todayDayOfWeek, 1);
  assert.deepEqual(
    startOfDeload.todayTemplates.map((t) => t.id),
    ["tpl-deload"]
  );
});

test("computeProgramSchedule detecta ciclo completado tras la última semana", () => {
  const schedule = computeProgramSchedule(makeProgram(), [], "2027-03-05");
  assert.equal(schedule.cycleStatus, "completed");
  assert.equal(schedule.activePhase, null);
  assert.equal(schedule.currentWeekNumber, null);
  assert.equal(schedule.phases.every((p) => p.status === "completed"), true);
});

test("buildLadderReps y getEffectiveRestSecondsForSet generan Escalera 3-7 y micropausa de 15 s", () => {
  assert.deepEqual(buildLadderReps(1), [3, 4, 5, 6, 7]);
  assert.deepEqual(buildLadderReps(2), [3, 4, 5, 6, 7, 3, 4, 5, 6, 7]);
  assert.deepEqual(buildLadderReps(5), [3, 4, 5, 6, 7]);

  // Peldaños 1..4 descansan 15 s; peldaño 5 descansa el objetivo completo
  assert.equal(
    getEffectiveRestSecondsForSet({
      setProtocol: "ladder_3_7",
      setNumber: 1,
      totalSets: 5,
      targetRestSeconds: 90,
      defaultRestSeconds: 90,
    }),
    15
  );
  assert.equal(
    getEffectiveRestSecondsForSet({
      setProtocol: "ladder_3_7",
      setNumber: 4,
      totalSets: 5,
      targetRestSeconds: 90,
      defaultRestSeconds: 90,
    }),
    15
  );
  assert.equal(
    getEffectiveRestSecondsForSet({
      setProtocol: "ladder_3_7",
      setNumber: 5,
      totalSets: 5,
      targetRestSeconds: 90,
      defaultRestSeconds: 90,
    }),
    90
  );
  assert.equal(
    getEffectiveRestSecondsForSet({
      setProtocol: "standard",
      setNumber: 1,
      totalSets: 4,
      targetRestSeconds: 120,
      defaultRestSeconds: 90,
    }),
    120
  );
});

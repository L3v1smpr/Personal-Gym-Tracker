import type { SetProtocol, TrainingPhaseRow } from "@/types/database";
import type {
  TrainingProgramWithPhases,
  WorkoutTemplateWithExercises,
} from "@/types/workout";

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function parseIsoUtcNoon(isoDate: string): Date {
  const match = ISO_DATE_RE.exec(isoDate.trim());
  if (!match) {
    const fallback = new Date();
    return new Date(
      Date.UTC(fallback.getFullYear(), fallback.getMonth(), fallback.getDate(), 12, 0, 0)
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day, 12, 0, 0));
}

function formatUtcDateIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = parseIsoUtcNoon(isoDate);
  base.setUTCDate(base.getUTCDate() + Math.trunc(days));
  return formatUtcDateIso(base);
}

export function diffDaysIso(aIso: string, bIso: string): number {
  const a = parseIsoUtcNoon(aIso).getTime();
  const b = parseIsoUtcNoon(bIso).getTime();
  return Math.round((a - b) / MS_PER_DAY);
}

/**
 * Devuelve el día de la semana ISO (1 = Lunes .. 7 = Domingo).
 */
export function getIsoWeekdayFromIso(isoDate: string): number {
  const utcDay = parseIsoUtcNoon(isoDate).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function formatIsoDateShortEs(isoDate: string): string {
  const date = parseIsoUtcNoon(isoDate);
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatIsoDateLongEs(isoDate: string): string {
  const date = parseIsoUtcNoon(isoDate);
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Genera la secuencia de repeticiones para una Escalera 3-7 (5 peldaños: 3-4-5-6-7).
 * Si targetSets <= 4 se interpreta como número de vueltas de escalera.
 * Si targetSets >= 5 se redondea al múltiplo de 5 más cercano (1 a 4 vueltas).
 */
export function buildLadderReps(targetSets: number): number[] {
  const baseRung = [3, 4, 5, 6, 7];
  const safe = Math.max(1, Math.round(targetSets || 1));
  const ladders =
    safe <= 4 ? safe : Math.max(1, Math.min(4, Math.round(safe / baseRung.length)));
  const out: number[] = [];
  for (let i = 0; i < ladders; i += 1) {
    out.push(...baseRung);
  }
  return out;
}

export function getEffectiveRestSecondsForSet(params: {
  setProtocol?: SetProtocol | null;
  setNumber: number;
  totalSets: number;
  targetRestSeconds: number;
  defaultRestSeconds: number;
}): number {
  if (
    params.setProtocol === "ladder_3_7" &&
    params.setNumber % 5 !== 0 &&
    params.setNumber < params.totalSets
  ) {
    return 15;
  }
  return params.targetRestSeconds || params.defaultRestSeconds;
}

export type CycleStatus = "upcoming" | "active" | "completed";
export type PhaseStatus = "upcoming" | "active" | "completed";

export interface ComputedPhaseSchedule {
  phase: TrainingPhaseRow;
  phaseIndex: number;
  startDate: string;
  endDate: string;
  startWeek: number;
  endWeek: number;
  status: PhaseStatus;
  daysRemainingInPhase: number;
  nextPhaseStartDate: string | null;
}

export interface ComputedDaySlot {
  dateIso: string;
  dayOfWeek: number;
  isToday: boolean;
  templates: WorkoutTemplateWithExercises[];
}

export interface ComputedWeekSchedule {
  weekNumber: number;
  phaseId: string;
  phaseName: string;
  phaseIndex: number;
  isDeload: boolean;
  startDate: string;
  endDate: string;
  isCurrentWeek: boolean;
  days: ComputedDaySlot[];
}

export interface ComputedProgramSchedule {
  program: TrainingProgramWithPhases;
  cycleStartDate: string;
  cycleEndDate: string | null;
  totalWeeks: number;
  cycleStatus: CycleStatus;
  daysUntilStart: number;
  currentWeekNumber: number | null;
  phases: ComputedPhaseSchedule[];
  weeks: ComputedWeekSchedule[];
  activePhase: ComputedPhaseSchedule | null;
  nextPhase: ComputedPhaseSchedule | null;
  daysUntilPhaseChange: number | null;
  phaseChangeDate: string | null;
  todayIso: string;
  todayDayOfWeek: number;
  todayTemplates: WorkoutTemplateWithExercises[];
}

export function computeProgramSchedule(
  program: TrainingProgramWithPhases,
  templates: WorkoutTemplateWithExercises[],
  todayIso: string = toLocalIsoDate(new Date())
): ComputedProgramSchedule {
  const sortedPhases = [...program.phases].sort((a, b) => a.phase_order - b.phase_order);
  const cycleStartDate = program.start_date.slice(0, 10);
  const todayDayOfWeek = getIsoWeekdayFromIso(todayIso);

  const phases: ComputedPhaseSchedule[] = [];
  const weeks: ComputedWeekSchedule[] = [];

  let cursorDate = cycleStartDate;
  let weekCursor = 1;

  for (let i = 0; i < sortedPhases.length; i += 1) {
    const phase = sortedPhases[i];
    const durationWeeks = Math.max(1, Math.min(52, Math.trunc(phase.duration_weeks || 1)));
    const startDate = cursorDate;
    const endDate = addDaysIso(startDate, durationWeeks * 7 - 1);
    const startWeek = weekCursor;
    const endWeek = weekCursor + durationWeeks - 1;
    const nextPhaseStartDate = i < sortedPhases.length - 1 ? addDaysIso(endDate, 1) : null;

    let status: PhaseStatus = "upcoming";
    let daysRemainingInPhase = 0;

    if (todayIso < startDate) {
      status = "upcoming";
      daysRemainingInPhase = durationWeeks * 7;
    } else if (todayIso > endDate) {
      status = "completed";
      daysRemainingInPhase = 0;
    } else {
      status = "active";
      daysRemainingInPhase = diffDaysIso(endDate, todayIso) + 1;
    }

    phases.push({
      phase,
      phaseIndex: i,
      startDate,
      endDate,
      startWeek,
      endWeek,
      status,
      daysRemainingInPhase,
      nextPhaseStartDate,
    });

    for (let w = 0; w < durationWeeks; w += 1) {
      const weekNumber = startWeek + w;
      const wStart = addDaysIso(startDate, w * 7);
      const wEnd = addDaysIso(wStart, 6);
      const isCurrentWeek = todayIso >= wStart && todayIso <= wEnd;

      const days: ComputedDaySlot[] = [];
      for (let d = 0; d < 7; d += 1) {
        const dateIso = addDaysIso(wStart, d);
        const dayOfWeek = getIsoWeekdayFromIso(dateIso);
        const assigned = templates.filter(
          (tpl) => tpl.phase_id === phase.id && tpl.day_of_week === dayOfWeek
        );
        days.push({
          dateIso,
          dayOfWeek,
          isToday: dateIso === todayIso,
          templates: assigned,
        });
      }

      weeks.push({
        weekNumber,
        phaseId: phase.id,
        phaseName: phase.name,
        phaseIndex: i,
        isDeload: phase.is_deload,
        startDate: wStart,
        endDate: wEnd,
        isCurrentWeek,
        days,
      });
    }

    cursorDate = addDaysIso(endDate, 1);
    weekCursor = endWeek + 1;
  }

  const totalWeeks = weekCursor - 1;
  const cycleEndDate = totalWeeks > 0 ? addDaysIso(cycleStartDate, totalWeeks * 7 - 1) : null;

  let cycleStatus: CycleStatus = "upcoming";
  let daysUntilStart = 0;
  let currentWeekNumber: number | null = null;

  if (!cycleEndDate || todayIso < cycleStartDate) {
    cycleStatus = "upcoming";
    daysUntilStart = Math.max(0, diffDaysIso(cycleStartDate, todayIso));
  } else if (todayIso > cycleEndDate) {
    cycleStatus = "completed";
    daysUntilStart = 0;
  } else {
    cycleStatus = "active";
    const elapsedDays = diffDaysIso(todayIso, cycleStartDate);
    currentWeekNumber = Math.min(totalWeeks, Math.floor(elapsedDays / 7) + 1);
  }

  const activePhase = phases.find((p) => p.status === "active") ?? null;
  const nextPhase = activePhase
    ? phases[activePhase.phaseIndex + 1] ?? null
    : cycleStatus === "upcoming"
      ? phases[0] ?? null
      : null;

  const phaseChangeDate = activePhase?.nextPhaseStartDate ?? null;
  const daysUntilPhaseChange = phaseChangeDate
    ? Math.max(0, diffDaysIso(phaseChangeDate, todayIso))
    : null;

  let todayTemplates: WorkoutTemplateWithExercises[] = [];
  if (activePhase) {
    todayTemplates = templates.filter(
      (tpl) =>
        tpl.phase_id === activePhase.phase.id && tpl.day_of_week === todayDayOfWeek
    );
  }
  if (todayTemplates.length === 0 && cycleStatus === "active") {
    todayTemplates = templates.filter(
      (tpl) => !tpl.phase_id && tpl.day_of_week === todayDayOfWeek
    );
  }

  return {
    program,
    cycleStartDate,
    cycleEndDate,
    totalWeeks,
    cycleStatus,
    daysUntilStart,
    currentWeekNumber,
    phases,
    weeks,
    activePhase,
    nextPhase,
    daysUntilPhaseChange,
    phaseChangeDate,
    todayIso,
    todayDayOfWeek,
    todayTemplates,
  };
}

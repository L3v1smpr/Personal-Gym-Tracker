import type {
  ExerciseModality,
  ExerciseRow,
  ExerciseTrackingType,
  SessionType,
  SetProtocol,
} from "@/types/database";
import { normalizeSearch } from "@/lib/utils";

export type CsvDelimiter = "," | ";" | "\t";

export type CanonicalCsvField =
  | "rutina"
  | "dia"
  | "tipo_sesion"
  | "duracion_min"
  | "fase"
  | "descripcion"
  | "calentamiento"
  | "seguridad"
  | "ejercicio"
  | "protocolo"
  | "superserie"
  | "series"
  | "reps"
  | "reps_min"
  | "reps_max"
  | "duracion_seg"
  | "peso_objetivo_kg"
  | "tempo"
  | "rir"
  | "descanso_seg"
  | "notas"
  | "musculo"
  | "modalidad"
  | "equipamiento";

const HEADER_ALIASES: Record<CanonicalCsvField, string[]> = {
  rutina: [
    "rutina",
    "nombre rutina",
    "nombre_rutina",
    "entrenamiento",
    "nombre entrenamiento",
    "sesion",
    "workout",
    "template",
    "plantilla",
  ],
  dia: ["dia", "dia semana", "dia_semana", "day", "weekday"],
  tipo_sesion: ["tipo sesion", "tipo_sesion", "tipo", "modalidad sesion", "session type"],
  duracion_min: [
    "duracion min",
    "duracion_min",
    "duracion estimada min",
    "duracion_estimada_min",
    "minutos",
    "duration min",
    "estimated duration min",
  ],
  fase: ["fase", "bloque", "mesociclo", "phase", "block"],
  descripcion: ["descripcion", "objetivo", "objetivo sesion", "description"],
  calentamiento: ["calentamiento", "warmup", "calentamiento notas", "activacion"],
  seguridad: [
    "seguridad",
    "semaforo",
    "reglas",
    "reglas sesion",
    "cuidados",
    "safety",
    "safety notes",
  ],
  ejercicio: ["ejercicio", "nombre ejercicio", "nombre_ejercicio", "exercise", "movement"],
  protocolo: ["protocolo", "metodo", "esquema", "set protocol", "protocol"],
  superserie: ["superserie", "grupo superserie", "superset", "superset group", "ss"],
  series: ["series", "sets", "rondas", "vueltas"],
  reps: ["reps", "repeticiones", "rango reps", "rep range"],
  reps_min: ["reps min", "reps_min", "min reps", "target reps min"],
  reps_max: ["reps max", "reps_max", "max reps", "target reps max"],
  duracion_seg: [
    "duracion seg",
    "duracion_seg",
    "tiempo seg",
    "tiempo",
    "duracion",
    "duration seconds",
    "duration",
  ],
  peso_objetivo_kg: [
    "peso objetivo kg",
    "peso_objetivo_kg",
    "peso kg",
    "peso",
    "carga kg",
    "carga",
    "lastre kg",
    "lastre",
    "target weight kg",
    "weight kg",
  ],
  tempo: ["tempo", "cadencia", "excentrica"],
  rir: ["rir", "rir objetivo", "target rir", "intensidad rir"],
  descanso_seg: [
    "descanso seg",
    "descanso_seg",
    "descanso",
    "pausa",
    "rest",
    "rest seconds",
  ],
  notas: ["notas", "indicaciones", "notas ejercicio", "cues", "notes", "observaciones"],
  musculo: ["musculo", "grupo muscular", "musculo principal", "primary muscle", "muscle"],
  modalidad: ["modalidad", "modality"],
  equipamiento: ["equipamiento", "equipo", "equipment"],
};

const HEADER_LOOKUP = new Map<string, CanonicalCsvField>();
for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [
  CanonicalCsvField,
  string[],
][]) {
  for (const alias of aliases) {
    HEADER_LOOKUP.set(normalizeSearch(alias).replace(/-/g, " "), field);
  }
}

export function stripBom(input: string): string {
  return input.replace(/^\uFEFF/, "");
}

function countUnquoted(line: string, delimiter: CsvDelimiter): number {
  let inQuotes = false;
  let count = 0;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && ch === delimiter) {
      count += 1;
    }
  }
  return count;
}

export function detectCsvDelimiter(raw: string): CsvDelimiter {
  const cleaned = stripBom(raw);
  const firstLine =
    cleaned.split(/\r?\n/).find((line) => line.trim().length > 0) ?? "";
  const candidates: CsvDelimiter[] = [";", ",", "\t"];
  let best: CsvDelimiter = ",";
  let bestCount = -1;
  for (const delim of candidates) {
    const count = countUnquoted(firstLine, delim);
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

/**
 * Parser RFC-4180 con soporte para comillas, saltos de línea dentro de celdas,
 * BOM UTF-8 y delimitadores `,`, `;` (Excel en español) o tabulador `\t`.
 */
export function parseDelimitedRows(raw: string, delimiter?: CsvDelimiter): string[][] {
  const text = stripBom(raw);
  const delim = delimiter ?? detectCsvDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") {
        i += 1;
      }
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function parseLocalizedNumber(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, "")
    .replace(/,/g, ".");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDayOfWeekEs(raw: string | undefined): number | null {
  if (!raw) return null;
  const norm = normalizeSearch(raw);
  if (!norm) return null;
  if (/^[1-7]$/.test(norm)) return Number(norm);
  if (norm.startsWith("lun") || norm.startsWith("mon")) return 1;
  if (norm.startsWith("mar") || norm.startsWith("tue")) return 2;
  if (norm.startsWith("mie") || norm.startsWith("wed")) return 3;
  if (norm.startsWith("jue") || norm.startsWith("thu")) return 4;
  if (norm.startsWith("vie") || norm.startsWith("fri")) return 5;
  if (norm.startsWith("sab") || norm.startsWith("sat")) return 6;
  if (norm.startsWith("dom") || norm.startsWith("sun")) return 7;
  return null;
}

export function parseSessionTypeEs(raw: string | undefined): SessionType | null {
  if (!raw) return null;
  const norm = normalizeSearch(raw);
  if (!norm) return null;
  if (norm.includes("calisten") || norm === "calisthenics") return "calisthenics";
  if (norm.includes("hibrid") || norm === "hybrid") return "hybrid";
  if (
    norm.includes("cardio") ||
    norm.includes("deporte") ||
    norm.includes("sport") ||
    norm.includes("hiit") ||
    norm.includes("zona 2") ||
    norm.includes("resistencia")
  ) {
    return "cardio_sport";
  }
  if (norm.includes("fuerza") || norm.includes("hipertrofia") || norm === "strength") {
    return "strength";
  }
  return null;
}

export function parseSupersetGroup(raw: string | undefined): string | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (!upper || upper === "-" || upper === "NO" || upper === "NONE") return null;

  const ssMatch = /^SS\s*([1-6])$/.exec(upper);
  if (ssMatch) {
    return ["A", "B", "C", "D", "E", "F"][Number(ssMatch[1]) - 1] ?? null;
  }

  const numMatch = /^([1-6])$/.exec(upper);
  if (numMatch) {
    return ["A", "B", "C", "D", "E", "F"][Number(numMatch[1]) - 1] ?? null;
  }

  const letterMatch = /^([A-F])/.exec(upper);
  if (letterMatch) return letterMatch[1];

  return null;
}

export function parseSetProtocol(
  rawProtocol: string | undefined,
  rawReps: string | undefined
): SetProtocol {
  const protoNorm = normalizeSearch(rawProtocol ?? "");
  const repsNorm = normalizeSearch(rawReps ?? "");

  if (
    protoNorm.includes("3-7") ||
    protoNorm.includes("3 7") ||
    protoNorm.includes("escalera") ||
    protoNorm.includes("ladder")
  ) {
    return "ladder_3_7";
  }
  if (protoNorm.includes("amrap") || protoNorm.includes("max")) {
    return "amrap";
  }
  if (
    protoNorm.includes("interval") ||
    protoNorm.includes("hiit") ||
    protoNorm.includes("emom") ||
    protoNorm.includes("tabata")
  ) {
    return "intervals";
  }

  if (repsNorm === "3-7" || repsNorm.includes("escalera 3-7") || repsNorm.includes("ladder 3-7")) {
    return "ladder_3_7";
  }
  if (repsNorm.includes("amrap")) {
    return "amrap";
  }

  return "standard";
}

export function parseDurationToSeconds(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === "-") return null;

  // Formato MM:SS o HH:MM:SS
  const colonMatch = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(trimmed);
  if (colonMatch) {
    if (colonMatch[3] !== undefined) {
      return (
        Number(colonMatch[1]) * 3600 +
        Number(colonMatch[2]) * 60 +
        Number(colonMatch[3])
      );
    }
    return Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
  }

  // Minutos (ej. "2,5 min", "45m", "3 minutos")
  const minMatch = /^(\d+(?:[.,]\d+)?)\s*(min|mins|minuto|minutos|m)$/.exec(trimmed);
  if (minMatch) {
    const mins = parseLocalizedNumber(minMatch[1]);
    return mins !== null ? Math.round(mins * 60) : null;
  }

  // Segundos (ej. "90s", "90 seg", "90")
  const secMatch = /^(\d+(?:[.,]\d+)?)\s*(s|seg|segs|segundo|segundos)?$/.exec(trimmed);
  if (secMatch) {
    const secs = parseLocalizedNumber(secMatch[1]);
    return secs !== null ? Math.round(secs) : null;
  }

  return null;
}

export function parseTargetWeightKg(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (
    !cleaned ||
    cleaned === "-" ||
    cleaned === "pc" ||
    cleaned === "bw" ||
    cleaned === "bodyweight" ||
    cleaned === "peso corporal" ||
    cleaned === "libre"
  ) {
    return null;
  }
  const match = /^\+?\s*(\d+(?:[.,]\d+)?)\s*(kg|kilos?)?$/.exec(cleaned);
  if (!match) return null;
  const value = parseLocalizedNumber(match[1]);
  if (value === null || value < 0) return null;
  return Math.round(value * 100) / 100;
}

export function parseRirValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().replace(/^rir\s*/, "").replace("+", "");
  if (!cleaned || cleaned === "-") return null;

  const rangeMatch = /^(\d+(?:[.,]\d+)?)\s*[-–/]\s*(\d+(?:[.,]\d+)?)$/.exec(cleaned);
  if (rangeMatch) {
    const a = parseLocalizedNumber(rangeMatch[1]);
    const b = parseLocalizedNumber(rangeMatch[2]);
    if (a !== null && b !== null) {
      const avg = (a + b) / 2;
      return Math.max(0, Math.min(5, Math.round(avg * 2) / 2));
    }
  }

  const single = parseLocalizedNumber(cleaned);
  if (single === null) return null;
  return Math.max(0, Math.min(5, Math.round(single * 2) / 2));
}

export function parseRepsRange(
  rawReps: string | undefined,
  rawMin: string | undefined,
  rawMax: string | undefined
): { min: number | null; max: number | null } {
  const minExplicit = rawMin ? parseLocalizedNumber(rawMin) : null;
  const maxExplicit = rawMax ? parseLocalizedNumber(rawMax) : null;

  if (minExplicit !== null || maxExplicit !== null) {
    const min = minExplicit !== null ? Math.max(1, Math.round(minExplicit)) : null;
    const max =
      maxExplicit !== null ? Math.max(min ?? 1, Math.round(maxExplicit)) : min;
    return { min, max };
  }

  if (!rawReps) return { min: null, max: null };
  const cleaned = rawReps.trim().toLowerCase().replace(/\s*reps?$/, "");
  if (!cleaned || cleaned === "-" || cleaned.includes("amrap")) {
    return { min: null, max: null };
  }

  const rangeMatch = /^(\d+)\s*[-–/a]\s*(\d+)$/.exec(cleaned);
  if (rangeMatch) {
    const a = Math.max(1, Number(rangeMatch[1]));
    const b = Math.max(1, Number(rangeMatch[2]));
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }

  const singleMatch = /^(\d+)$/.exec(cleaned);
  if (singleMatch) {
    const n = Math.max(1, Number(singleMatch[1]));
    return { min: n, max: n };
  }

  return { min: null, max: null };
}

export interface InferredExerciseMeta {
  primary_muscle: string;
  modality: ExerciseModality;
  tracking_type: ExerciseTrackingType;
  equipment: string;
}

export function inferExerciseMeta(
  name: string,
  hints?: {
    muscle?: string;
    modality?: string;
    equipment?: string;
    hasDuration?: boolean;
    hasWeight?: boolean;
  }
): InferredExerciseMeta {
  const norm = normalizeSearch(name);

  let primary_muscle = "Espalda";
  if (hints?.muscle) {
    const m = normalizeSearch(hints.muscle);
    if (m.includes("pech")) primary_muscle = "Pecho";
    else if (m.includes("espald") || m.includes("dors")) primary_muscle = "Espalda";
    else if (m.includes("cuad")) primary_muscle = "Cuádriceps";
    else if (m.includes("isqu") || m.includes("femoral")) primary_muscle = "Isquiotibiales";
    else if (m.includes("glut")) primary_muscle = "Glúteos";
    else if (m.includes("hombr") || m.includes("delt")) primary_muscle = "Hombros";
    else if (m.includes("bic")) primary_muscle = "Bíceps";
    else if (m.includes("tric")) primary_muscle = "Tríceps";
    else if (m.includes("gemel") || m.includes("soleo") || m.includes("pantorr"))
      primary_muscle = "Gemelos";
    else if (m.includes("core") || m.includes("abdom")) primary_muscle = "Core";
    else if (m.includes("lumb")) primary_muscle = "Lumbar";
    else if (m.includes("cardio") || m.includes("resist")) primary_muscle = "Cardio";
  } else if (
    /press|banca|pecho|apertura|flexion|push-?up|fondo|dip/.test(norm)
  ) {
    primary_muscle = /militar|hombro|lateral|pajaro|face pull/.test(norm)
      ? "Hombros"
      : /tricep|frances|dip|fondo/.test(norm)
        ? "Tríceps"
        : "Pecho";
  } else if (/dominad|pull-?up|chin-?up|remo|row|jalon|pulldown/.test(norm)) {
    primary_muscle = "Espalda";
  } else if (/sentadill|squat|bulgar|zancada|lunge|prensa/.test(norm)) {
    primary_muscle = "Cuádriceps";
  } else if (/rumano|muerto|deadlift|curl femoral|nordic/.test(norm)) {
    primary_muscle = "Isquiotibiales";
  } else if (/hip thrust|puente|glute/.test(norm)) {
    primary_muscle = "Glúteos";
  } else if (/talon|gemel|soleo|calf/.test(norm)) {
    primary_muscle = "Gemelos";
  } else if (/curl|bicep|martillo/.test(norm)) {
    primary_muscle = "Bíceps";
  } else if (/tricep|frances|extension|skull/.test(norm)) {
    primary_muscle = "Tríceps";
  } else if (/hombro|militar|lateral|elevacion|pajaro|delt/.test(norm)) {
    primary_muscle = "Hombros";
  } else if (/plancha|plank|core|abdom|crunch|hollow|l-?sit|elevacion.*piern/.test(norm)) {
    primary_muscle = "Core";
  } else if (/trote|correr|sprint|hiit|zona 2|caminata|ruck|bici|salto|pogo/.test(norm)) {
    primary_muscle = "Cardio";
  }

  let modality: ExerciseModality = "free_weight";
  if (hints?.modality) {
    const mod = normalizeSearch(hints.modality);
    if (mod.includes("barra") || mod === "barbell") modality = "barbell";
    else if (mod.includes("mancuerna") || mod === "dumbbell") modality = "dumbbell";
    else if (mod.includes("maquina") || mod === "machine") modality = "machine";
    else if (mod.includes("polea") || mod === "cable") modality = "cable";
    else if (mod.includes("calistenia lastr") || mod === "calisthenics_weighted")
      modality = "calisthenics_weighted";
    else if (mod.includes("calisten") || mod === "calisthenics_bodyweight")
      modality = "calisthenics_bodyweight";
    else if (mod.includes("isometr") || mod === "isometric_time")
      modality = "isometric_time";
    else if (mod.includes("cardio") || mod.includes("deporte") || mod === "cardio_sport")
      modality = "cardio_sport";
  } else if (/mancuerna|dumbbell/.test(norm)) {
    modality = "dumbbell";
  } else if (/barra|barbell|zercher|rumano/.test(norm)) {
    modality = "barbell";
  } else if (/polea|cable/.test(norm)) {
    modality = "cable";
  } else if (/maquina|machine|prensa/.test(norm)) {
    modality = "machine";
  } else if (/trote|correr|sprint|hiit|zona 2|caminata|ruck|bici|interval/.test(norm)) {
    modality = "cardio_sport";
  } else if (/plancha|plank|wall sit|isometr|hold/.test(norm)) {
    modality = "isometric_time";
  } else if (/dominad|fondo|flexion|push-?up|pull-?up|dip/.test(norm)) {
    modality = hints?.hasWeight ? "calisthenics_weighted" : "calisthenics_bodyweight";
  }

  let tracking_type: ExerciseTrackingType = "weight_reps";
  if (modality === "cardio_sport") {
    tracking_type = "distance_duration";
  } else if (modality === "isometric_time" || hints?.hasDuration) {
    tracking_type = "duration_only";
  } else if (modality === "calisthenics_weighted") {
    tracking_type = "weighted_bodyweight_reps";
  } else if (modality === "calisthenics_bodyweight") {
    tracking_type = "bodyweight_reps";
  }

  const equipment =
    hints?.equipment?.trim() ||
    (modality === "barbell"
      ? "Barra y discos"
      : modality === "dumbbell"
        ? "Mancuernas"
        : modality === "cable"
          ? "Polea"
          : modality === "machine"
            ? "Máquina"
            : modality === "calisthenics_bodyweight" ||
                modality === "calisthenics_weighted"
              ? "Barra / Paralelas"
              : modality === "cardio_sport"
                ? "Libre / Exterior"
                : "Peso corporal");

  return { primary_muscle, modality, tracking_type, equipment };
}

export type ExerciseMatchKind = "exact" | "alias" | "fuzzy" | "unmatched";

export interface ExerciseMatchResult {
  exercise: ExerciseRow | null;
  kind: ExerciseMatchKind;
  score: number;
}

function tokenize(value: string): string[] {
  return normalizeSearch(value)
    .replace(/-/g, " ")
    .split(" ")
    .filter((token) => token.length > 1);
}

export function matchExerciseBilingual(
  queryName: string,
  catalog: ExerciseRow[]
): ExerciseMatchResult {
  const normQuery = normalizeSearch(queryName).replace(/-/g, " ");
  if (!normQuery) return { exercise: null, kind: "unmatched", score: 0 };

  // 1. Coincidencia exacta por nombre principal (ES o EN)
  for (const ex of catalog) {
    const es = normalizeSearch(ex.name_es).replace(/-/g, " ");
    const en = normalizeSearch(ex.canonical_name_en).replace(/-/g, " ");
    if (normQuery === es || normQuery === en) {
      return { exercise: ex, kind: "exact", score: 1 };
    }
  }

  // 2. Coincidencia exacta por alias (ES o EN)
  for (const ex of catalog) {
    const aliases = [...(ex.aliases_es ?? []), ...(ex.aliases_en ?? [])].map((a) =>
      normalizeSearch(a).replace(/-/g, " ")
    );
    if (aliases.includes(normQuery)) {
      return { exercise: ex, kind: "alias", score: 0.95 };
    }
  }

  // 3. Coincidencia difusa por solapamiento de tokens
  const queryTokens = tokenize(queryName);
  if (queryTokens.length === 0) {
    return { exercise: null, kind: "unmatched", score: 0 };
  }

  let bestEx: ExerciseRow | null = null;
  let bestScore = 0;

  for (const ex of catalog) {
    const candidates = [
      ex.name_es,
      ex.canonical_name_en,
      ...(ex.aliases_es ?? []),
      ...(ex.aliases_en ?? []),
    ];
    for (const candidate of candidates) {
      const candTokens = tokenize(candidate);
      if (candTokens.length === 0) continue;
      let shared = 0;
      for (const qt of queryTokens) {
        if (candTokens.includes(qt)) shared += 1;
      }
      if (shared === 0) continue;
      const recall = shared / queryTokens.length;
      const precision = shared / candTokens.length;
      const score = (recall * 2 * precision) / (recall + precision);
      if (score > bestScore) {
        bestScore = score;
        bestEx = ex;
      }
    }
  }

  if (bestEx && bestScore >= 0.72) {
    return { exercise: bestEx, kind: "fuzzy", score: Math.round(bestScore * 100) / 100 };
  }

  return { exercise: null, kind: "unmatched", score: 0 };
}

export interface ParsedCsvExerciseRow {
  rowNumber: number;
  exerciseName: string;
  superset_group: string | null;
  set_protocol: SetProtocol;
  target_sets: number;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_duration_seconds: number | null;
  target_weight_kg: number | null;
  tempo: string | null;
  target_rir: number | null;
  target_rest_seconds: number;
  notes: string | null;
  match: ExerciseMatchResult;
  inferred: InferredExerciseMeta;
}

export interface ParsedCsvRoutine {
  key: string;
  name: string;
  phaseName: string | null;
  day_of_week: number | null;
  session_type: SessionType;
  estimated_duration_min: number | null;
  description: string | null;
  warmup_notes: string | null;
  safety_notes: string | null;
  exercises: ParsedCsvExerciseRow[];
}

export interface CsvParseResult {
  delimiter: CsvDelimiter;
  detectedColumns: CanonicalCsvField[];
  routines: ParsedCsvRoutine[];
  errors: string[];
  warnings: string[];
  stats: {
    totalRows: number;
    routineCount: number;
    exerciseCount: number;
    exactMatches: number;
    aliasMatches: number;
    fuzzyMatches: number;
    unmatchedCount: number;
  };
}

function inferSessionTypeFromExercises(items: ParsedCsvExerciseRow[]): SessionType {
  const mods = items.map((i) => i.match.exercise?.modality ?? i.inferred.modality);
  const hasCardio = mods.some((m) => m === "cardio_sport");
  const hasCalis = mods.some(
    (m) => m === "calisthenics_bodyweight" || m === "calisthenics_weighted"
  );
  const hasWeights = mods.some(
    (m) => m === "barbell" || m === "dumbbell" || m === "machine" || m === "cable" || m === "free_weight"
  );

  if (hasCardio && !hasWeights && !hasCalis) return "cardio_sport";
  if (hasCalis && !hasWeights && !hasCardio) return "calisthenics";
  if ((hasCalis && hasWeights) || (hasCardio && (hasWeights || hasCalis))) return "hybrid";
  return "strength";
}

export function parseWorkoutCsv(
  rawText: string,
  catalog: ExerciseRow[],
  defaultRestSeconds = 90
): CsvParseResult {
  const delimiter = detectCsvDelimiter(rawText);
  const rows = parseDelimitedRows(rawText, delimiter);
  const errors: string[] = [];
  const warnings: string[] = [];

  if (rows.length < 2) {
    return {
      delimiter,
      detectedColumns: [],
      routines: [],
      errors: [
        "El archivo CSV debe tener una fila de encabezados y al menos una fila de datos.",
      ],
      warnings: [],
      stats: {
        totalRows: 0,
        routineCount: 0,
        exerciseCount: 0,
        exactMatches: 0,
        aliasMatches: 0,
        fuzzyMatches: 0,
        unmatchedCount: 0,
      },
    };
  }

  const headerRow = rows[0];
  const colIndex = new Map<CanonicalCsvField, number>();
  for (let i = 0; i < headerRow.length; i += 1) {
    const norm = normalizeSearch(headerRow[i]).replace(/-/g, " ");
    const field = HEADER_LOOKUP.get(norm);
    if (field && !colIndex.has(field)) {
      colIndex.set(field, i);
    }
  }

  if (!colIndex.has("rutina")) {
    errors.push(
      "Falta la columna obligatoria «rutina» (alias aceptados: nombre_rutina, entrenamiento, workout)."
    );
  }
  if (!colIndex.has("ejercicio")) {
    errors.push(
      "Falta la columna obligatoria «ejercicio» (alias aceptados: nombre_ejercicio, exercise)."
    );
  }

  if (errors.length > 0) {
    return {
      delimiter,
      detectedColumns: [...colIndex.keys()],
      routines: [],
      errors,
      warnings,
      stats: {
        totalRows: rows.length - 1,
        routineCount: 0,
        exerciseCount: 0,
        exactMatches: 0,
        aliasMatches: 0,
        fuzzyMatches: 0,
        unmatchedCount: 0,
      },
    };
  }

  const getCell = (row: string[], field: CanonicalCsvField): string => {
    const idx = colIndex.get(field);
    if (idx === undefined) return "";
    return (row[idx] ?? "").trim();
  };

  const routineMap = new Map<
    string,
    Omit<ParsedCsvRoutine, "session_type"> & { explicitSessionType: SessionType | null }
  >();

  let exactMatches = 0;
  let aliasMatches = 0;
  let fuzzyMatches = 0;
  let unmatchedCount = 0;
  let exerciseCount = 0;

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const rowNumber = r + 1;
    const routineName = getCell(row, "rutina");
    const exerciseName = getCell(row, "ejercicio");

    if (!routineName || !exerciseName) {
      warnings.push(
        `Fila ${rowNumber} omitida: falta el nombre de la rutina o del ejercicio.`
      );
      continue;
    }

    const phaseName = getCell(row, "fase") || null;
    const dayRaw = getCell(row, "dia");
    const parsedDay = parseDayOfWeekEs(dayRaw);
    if (dayRaw && parsedDay === null) {
      warnings.push(`Fila ${rowNumber}: día «${dayRaw}» no reconocido, se dejó sin día fijo.`);
    }

    const explicitSessionType = parseSessionTypeEs(getCell(row, "tipo_sesion"));
    const durationMinRaw = getCell(row, "duracion_min");
    const durationMinVal = durationMinRaw ? parseLocalizedNumber(durationMinRaw) : null;
    const description = getCell(row, "descripcion") || null;
    const warmupNotes = getCell(row, "calentamiento") || null;
    const safetyNotes = getCell(row, "seguridad") || null;

    const rawProtocol = getCell(row, "protocolo");
    const rawReps = getCell(row, "reps");
    const setProtocol = parseSetProtocol(rawProtocol, rawReps);
    const supersetGroup = parseSupersetGroup(getCell(row, "superserie"));

    const rawSets = getCell(row, "series");
    const parsedSets = rawSets ? parseLocalizedNumber(rawSets) : null;
    const defaultSets = setProtocol === "ladder_3_7" ? 1 : 3;
    const targetSets =
      parsedSets !== null && parsedSets >= 1
        ? Math.min(30, Math.round(parsedSets))
        : defaultSets;

    const repsRange = parseRepsRange(
      rawReps,
      getCell(row, "reps_min"),
      getCell(row, "reps_max")
    );
    const targetRepsMin =
      setProtocol === "ladder_3_7" ? (repsRange.min ?? 3) : repsRange.min;
    const targetRepsMax =
      setProtocol === "ladder_3_7" ? (repsRange.max ?? 7) : repsRange.max;

    const durationSegRaw = getCell(row, "duracion_seg");
    const targetDurationSeconds = parseDurationToSeconds(durationSegRaw);

    const weightRaw = getCell(row, "peso_objetivo_kg");
    const targetWeightKg = parseTargetWeightKg(weightRaw);
    if (weightRaw && targetWeightKg === null && !/^(pc|bw|libre|bodyweight|peso corporal|-)$/i.test(weightRaw)) {
      warnings.push(
        `Fila ${rowNumber}: peso objetivo «${weightRaw}» no numérico, se dejó vacío.`
      );
    }

    const tempo = getCell(row, "tempo") || null;
    const rirRaw = getCell(row, "rir");
    const targetRir = parseRirValue(rirRaw);
    if (rirRaw && targetRir === null && rirRaw !== "-") {
      warnings.push(`Fila ${rowNumber}: RIR «${rirRaw}» inválido, se dejó vacío.`);
    }

    const restRaw = getCell(row, "descanso_seg");
    const parsedRest = parseDurationToSeconds(restRaw);
    const targetRestSeconds =
      parsedRest !== null
        ? Math.max(10, Math.min(600, parsedRest))
        : defaultRestSeconds;

    const notes = getCell(row, "notas") || null;

    const match = matchExerciseBilingual(exerciseName, catalog);
    if (match.kind === "exact") exactMatches += 1;
    else if (match.kind === "alias") aliasMatches += 1;
    else if (match.kind === "fuzzy") fuzzyMatches += 1;
    else unmatchedCount += 1;

    const inferred = inferExerciseMeta(exerciseName, {
      muscle: getCell(row, "musculo") || undefined,
      modality: getCell(row, "modalidad") || undefined,
      equipment: getCell(row, "equipamiento") || undefined,
      hasDuration: targetDurationSeconds !== null && targetRepsMin === null,
      hasWeight: targetWeightKg !== null && targetWeightKg > 0,
    });

    const routineKey = `${normalizeSearch(phaseName ?? "")}::${normalizeSearch(routineName)}`;
    let bucket = routineMap.get(routineKey);
    if (!bucket) {
      bucket = {
        key: routineKey,
        name: routineName,
        phaseName,
        day_of_week: parsedDay,
        explicitSessionType,
        estimated_duration_min:
          durationMinVal !== null ? Math.max(5, Math.round(durationMinVal)) : null,
        description,
        warmup_notes: warmupNotes,
        safety_notes: safetyNotes,
        exercises: [],
      };
      routineMap.set(routineKey, bucket);
    } else {
      if (bucket.day_of_week === null && parsedDay !== null) bucket.day_of_week = parsedDay;
      if (!bucket.explicitSessionType && explicitSessionType) {
        bucket.explicitSessionType = explicitSessionType;
      }
      if (bucket.estimated_duration_min === null && durationMinVal !== null) {
        bucket.estimated_duration_min = Math.max(5, Math.round(durationMinVal));
      }
      if (!bucket.description && description) bucket.description = description;
      if (!bucket.warmup_notes && warmupNotes) bucket.warmup_notes = warmupNotes;
      if (!bucket.safety_notes && safetyNotes) bucket.safety_notes = safetyNotes;
    }

    bucket.exercises.push({
      rowNumber,
      exerciseName,
      superset_group: supersetGroup,
      set_protocol: setProtocol,
      target_sets: targetSets,
      target_reps_min: targetRepsMin,
      target_reps_max: targetRepsMax,
      target_duration_seconds: targetDurationSeconds,
      target_weight_kg: targetWeightKg,
      tempo,
      target_rir: targetRir,
      target_rest_seconds: targetRestSeconds,
      notes,
      match,
      inferred,
    });
    exerciseCount += 1;
  }

  const routines: ParsedCsvRoutine[] = [...routineMap.values()].map((bucket) => ({
    key: bucket.key,
    name: bucket.name,
    phaseName: bucket.phaseName,
    day_of_week: bucket.day_of_week,
    session_type:
      bucket.explicitSessionType ?? inferSessionTypeFromExercises(bucket.exercises),
    estimated_duration_min: bucket.estimated_duration_min,
    description: bucket.description,
    warmup_notes: bucket.warmup_notes,
    safety_notes: bucket.safety_notes,
    exercises: bucket.exercises,
  }));

  return {
    delimiter,
    detectedColumns: [...colIndex.keys()],
    routines,
    errors,
    warnings,
    stats: {
      totalRows: rows.length - 1,
      routineCount: routines.length,
      exerciseCount,
      exactMatches,
      aliasMatches,
      fuzzyMatches,
      unmatchedCount,
    },
  };
}

/**
 * Plantillas CSV genéricas y neutras (UTF-8 con BOM para Excel en español).
 * No contienen planes personales ni marcas de atletas específicos.
 */
export function generateSampleCsvTemplate(
  variant: "basic" | "advanced",
  delimiter: CsvDelimiter = ";"
): string {
  const sep = delimiter;
  const bom = "\uFEFF";

  if (variant === "basic") {
    const header = [
      "rutina",
      "dia",
      "tipo_sesion",
      "duracion_min",
      "ejercicio",
      "series",
      "reps",
      "peso_objetivo_kg",
      "rir",
      "descanso_seg",
      "notas",
    ].join(sep);

    const rows = [
      [
        "Torso Fuerza A",
        "Lunes",
        "fuerza",
        "55",
        "Press banca con barra",
        "4",
        "6-8",
        "60",
        "2",
        "150",
        "Escápulas retraídas y bajada controlada",
      ],
      [
        "Torso Fuerza A",
        "Lunes",
        "fuerza",
        "55",
        "Remo con barra",
        "4",
        "8-10",
        "50",
        "2",
        "120",
        "Pausa breve en la contracción",
      ],
      [
        "Pierna Base B",
        "Miércoles",
        "fuerza",
        "60",
        "Sentadilla con barra",
        "3",
        "8-10",
        "70",
        "2",
        "180",
        "Profundidad cómoda sin perder postura",
      ],
      [
        "Pierna Base B",
        "Miércoles",
        "fuerza",
        "60",
        "Peso muerto rumano",
        "3",
        "8-12",
        "60",
        "2",
        "120",
        "Bisagra de cadera con espalda neutra",
      ],
    ].map((cols) => cols.join(sep));

    return bom + [header, ...rows].join("\r\n");
  }

  const header = [
    "rutina",
    "fase",
    "dia",
    "tipo_sesion",
    "duracion_min",
    "calentamiento",
    "seguridad",
    "ejercicio",
    "protocolo",
    "superserie",
    "series",
    "reps",
    "duracion_seg",
    "peso_objetivo_kg",
    "tempo",
    "rir",
    "descanso_seg",
    "notas",
  ].join(sep);

  const rows = [
    [
      "Híbrido Ejemplo A",
      "Fase 1",
      "Lunes",
      "hibrido",
      "60",
      "5 min movilidad general + series de aproximación",
      "Escala de molestia 0-10: detener si >= 4",
      "Dominadas",
      "estandar",
      "A",
      "4",
      "6-8",
      "",
      "0",
      "2-1-1",
      "2",
      "120",
      "Pecho hacia la barra con control",
    ],
    [
      "Híbrido Ejemplo A",
      "Fase 1",
      "Lunes",
      "hibrido",
      "60",
      "",
      "",
      "Flexiones",
      "escalera_3_7",
      "A",
      "1",
      "3-7",
      "",
      "0",
      "2-0-1",
      "2",
      "90",
      "1 vuelta = 5 peldaños con 15 s entre ellos",
    ],
    [
      "Resistencia Ejemplo B",
      "Fase 1",
      "Miércoles",
      "cardio_sport",
      "45",
      "5 min trote muy suave",
      "Mantener ritmo conversacional",
      "Plancha frontal",
      "estandar",
      "",
      "3",
      "",
      "45s",
      "",
      "isometrico",
      "2",
      "60",
      "Abdomen y glúteos firmes",
    ],
    [
      "Resistencia Ejemplo B",
      "Fase 1",
      "Miércoles",
      "cardio_sport",
      "45",
      "",
      "",
      "Trote suave",
      "intervalos",
      "",
      "1",
      "",
      "30 min",
      "",
      "",
      "3",
      "60",
      "Ritmo continuo de base aeróbica",
    ],
  ].map((cols) => cols.join(sep));

  return bom + [header, ...rows].join("\r\n");
}

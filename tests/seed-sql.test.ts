import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MUSCLE_GROUPS } from "../src/lib/training/constants";
import { normalizeSearch } from "../src/lib/utils";

interface ParsedSeedRow {
  nameEs: string;
  canonicalNameEn: string;
  modality: string;
  trackingType: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  movekitExerciseId: string | null;
}

const VALID_MODALITIES = new Set([
  "barbell",
  "dumbbell",
  "machine",
  "cable",
  "free_weight",
  "calisthenics_bodyweight",
  "calisthenics_weighted",
  "isometric_time",
  "cardio_sport",
]);

const VALID_TRACKING_TYPES = new Set([
  "weight_reps",
  "bodyweight_reps",
  "weighted_bodyweight_reps",
  "assisted_bodyweight_reps",
  "duration_only",
  "distance_duration",
]);

const VALID_MUSCLES = new Set<string>(MUSCLE_GROUPS);

function splitTopLevelSqlFields(tupleContent: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuote = false;
  let bracketDepth = 0;

  for (let i = 0; i < tupleContent.length; i += 1) {
    const ch = tupleContent[i];
    const next = tupleContent[i + 1];

    if (inQuote) {
      current += ch;
      if (ch === "'" && next === "'") {
        current += next;
        i += 1;
      } else if (ch === "'") {
        inQuote = false;
      }
      continue;
    }

    if (ch === "'") {
      inQuote = true;
      current += ch;
      continue;
    }
    if (ch === "[") {
      bracketDepth += 1;
      current += ch;
      continue;
    }
    if (ch === "]") {
      bracketDepth -= 1;
      current += ch;
      continue;
    }
    if (ch === "," && bracketDepth === 0) {
      fields.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }

  if (current.trim()) {
    fields.push(current.trim());
  }
  return fields;
}

function unquoteSqlString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function parseSqlTextArray(raw: string): string[] {
  const trimmed = raw.trim();
  if (
    trimmed === "'{}'::text[]" ||
    trimmed === "'{}'" ||
    trimmed.toUpperCase() === "ARRAY[]::TEXT[]" ||
    trimmed.toUpperCase() === "ARRAY[]"
  ) {
    return [];
  }
  assert.ok(
    trimmed.startsWith("ARRAY[") && trimmed.endsWith("]"),
    `Formato de array SQL inesperado: ${trimmed}`
  );
  const inner = trimmed.slice("ARRAY[".length, -1).trim();
  if (!inner) return [];
  return splitTopLevelSqlFields(inner).map(unquoteSqlString);
}

function parseExerciseSeedSql(sql: string): ParsedSeedRow[] {
  const valuesIdx = sql.indexOf("VALUES");
  assert.ok(valuesIdx !== -1, "No se encontró VALUES en el SQL");
  const conflictIdx = sql.indexOf("ON CONFLICT", valuesIdx);
  assert.ok(conflictIdx !== -1, "No se encontró ON CONFLICT en el SQL");

  const block = sql.slice(valuesIdx + "VALUES".length, conflictIdx);
  const tuples: string[] = [];
  let inQuote = false;
  let inLineComment = false;
  let parenDepth = 0;
  let start = -1;

  for (let i = 0; i < block.length; i += 1) {
    const ch = block[i];
    const next = block[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (inQuote) {
      if (ch === "'" && next === "'") {
        i += 1;
      } else if (ch === "'") {
        inQuote = false;
      }
      continue;
    }
    if (ch === "-" && next === "-") {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === "'") {
      inQuote = true;
      continue;
    }
    if (ch === "(") {
      if (parenDepth === 0) start = i + 1;
      parenDepth += 1;
      continue;
    }
    if (ch === ")") {
      parenDepth -= 1;
      if (parenDepth === 0 && start !== -1) {
        tuples.push(block.slice(start, i));
        start = -1;
      }
    }
  }

  return tuples.map((tuple, idx) => {
    const fields = splitTopLevelSqlFields(tuple);
    assert.equal(
      fields.length,
      13,
      `Tupla #${idx + 1} tiene ${fields.length} columnas en lugar de 13: ${fields[1]}`
    );
    const movekitRaw = fields[11].trim();
    return {
      nameEs: unquoteSqlString(fields[1]),
      canonicalNameEn: unquoteSqlString(fields[2]),
      modality: unquoteSqlString(fields[5]),
      trackingType: unquoteSqlString(fields[6]),
      primaryMuscle: unquoteSqlString(fields[7]),
      secondaryMuscles: parseSqlTextArray(fields[8]),
      movekitExerciseId:
        movekitRaw.toUpperCase() === "NULL" ? null : unquoteSqlString(movekitRaw),
    };
  });
}

test("migraciones SQL 002 y 004 suman 178 ejercicios únicos y válidos", () => {
  const migDir = path.join(process.cwd(), "supabase", "migrations");
  const sql002 = fs.readFileSync(
    path.join(migDir, "20261226000002_seed_exercises.sql"),
    "utf8"
  );
  const sql004 = fs.readFileSync(
    path.join(migDir, "20261226000004_seed_movekit_catalog_expansion.sql"),
    "utf8"
  );

  assert.match(
    sql004.trim(),
    /ON CONFLICT \(name_es\) WHERE user_id IS NULL DO NOTHING;$/
  );

  const rows002 = parseExerciseSeedSql(sql002);
  const rows004 = parseExerciseSeedSql(sql004);

  assert.equal(rows002.length, 58, "La migración 002 debe tener 58 ejercicios");
  assert.equal(rows004.length, 120, "La migración 004 debe tener exactamente 120 ejercicios");

  const combined = [...rows002, ...rows004];
  assert.equal(combined.length, 178);

  const seenEs = new Set<string>();
  const seenEn = new Set<string>();
  const movekit002 = new Set<string>(
    rows002
      .map((r) => r.movekitExerciseId?.trim().toLowerCase())
      .filter((v): v is string => Boolean(v))
  );
  const seenMovekit004 = new Set<string>();

  for (const row of combined) {
    const keyEs = normalizeSearch(row.nameEs);
    assert.equal(
      seenEs.has(keyEs),
      false,
      `name_es duplicado detectado: "${row.nameEs}"`
    );
    seenEs.add(keyEs);

    const keyEn = row.canonicalNameEn.trim().toLowerCase();
    assert.equal(
      seenEn.has(keyEn),
      false,
      `canonical_name_en duplicado detectado: "${row.canonicalNameEn}"`
    );
    seenEn.add(keyEn);
  }

  for (const row of rows004) {
    if (row.movekitExerciseId) {
      const keyMk = row.movekitExerciseId.trim().toLowerCase();
      assert.equal(
        movekit002.has(keyMk),
        false,
        `movekit_exercise_id de 004 ya existe en 002: "${row.movekitExerciseId}"`
      );
      assert.equal(
        seenMovekit004.has(keyMk),
        false,
        `movekit_exercise_id duplicado dentro de 004: "${row.movekitExerciseId}"`
      );
      seenMovekit004.add(keyMk);
    }
  }

  for (const row of combined) {

    assert.ok(
      VALID_MODALITIES.has(row.modality),
      `Modalidad inválida "${row.modality}" en "${row.nameEs}"`
    );
    assert.ok(
      VALID_TRACKING_TYPES.has(row.trackingType),
      `tracking_type inválido "${row.trackingType}" en "${row.nameEs}"`
    );
    assert.ok(
      VALID_MUSCLES.has(row.primaryMuscle),
      `primary_muscle inválido "${row.primaryMuscle}" en "${row.nameEs}"`
    );
    for (const sec of row.secondaryMuscles) {
      assert.ok(
        VALID_MUSCLES.has(sec),
        `secondary_muscle inválido "${sec}" en "${row.nameEs}"`
      );
    }
  }
});

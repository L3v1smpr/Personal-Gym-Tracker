import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  PRIVACY_LAW_REFERENCE,
  PRIVACY_POLICY_VERSION,
  buildPortabilityPayload,
} from "../src/lib/privacy/constants";

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

test("no existen referencias personales en src/ ni tests/", () => {
  const forbidden = [/elvis/i, /peña/i, /penaloza/i, /peñaloza/i, /l3v1/i];
  const files = [
    ...walkFiles(path.join(process.cwd(), "src")),
    ...walkFiles(path.join(process.cwd(), "tests")),
  ];
  for (const file of files) {
    if (path.basename(file) === "privacy.test.ts") continue;
    const content = fs.readFileSync(file, "utf8");
    for (const pattern of forbidden) {
      assert.equal(
        pattern.test(content),
        false,
        `Se encontró una referencia personal (${pattern}) en ${file}`
      );
    }
  }
});

test("buildPortabilityPayload genera estructura JSON válida conforme a Ley N° 21.719", () => {
  const fixedDate = new Date("2026-12-26T20:00:00.000Z");
  const payload = buildPortabilityPayload({
    userId: "00000000-0000-0000-0000-000000000001",
    email: "atleta@ejemplo.com",
    profile: { id: "u1", display_name: "Alias" },
    consentLogs: [{ consent_type: "general_account", granted: true }],
    customExercises: [],
    templates: [],
    templateExercises: [],
    sessions: [],
    sessionExercises: [],
    workoutSets: [],
    exportedAt: fixedDate,
  });

  assert.equal(payload.metadata.legalBasis, PRIVACY_LAW_REFERENCE);
  assert.equal(payload.metadata.policyVersion, PRIVACY_POLICY_VERSION);
  assert.equal(payload.metadata.exportedAt, "2026-12-26T20:00:00.000Z");
  assert.equal(payload.metadata.format, "application/json");
  assert.equal(payload.counts.consentLogs, 1);
  assert.equal(payload.account.email, "atleta@ejemplo.com");
  assert.ok(JSON.stringify(payload).includes("Ley N° 21.719"));
});

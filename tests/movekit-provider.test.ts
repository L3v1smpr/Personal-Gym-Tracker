import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MoveKitProviderCore } from "../src/services/media/movekit-core";

test("MoveKitProviderCore resuelve los 12 ejercicios de muestra sin URLs de preview con marca de agua", async () => {
  const catalogPath = path.join(process.cwd(), "movekit", "catalog.json");
  assert.ok(fs.existsSync(catalogPath), "movekit/catalog.json debe existir");

  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as {
    exercises: { id: string; slug: string; name: string }[];
  };
  assert.equal(catalog.exercises.length, 12);

  const provider = new MoveKitProviderCore({ catalogPath });
  for (const ex of catalog.exercises) {
    const asset = await provider.resolve({
      id: `uuid-${ex.id}`,
      canonicalNameEn: ex.name,
      movekitExerciseId: ex.slug,
    });
    assert.equal(asset.source, "local");
    assert.ok(asset.videoUrl?.startsWith("/movekit/"));
    assert.ok(asset.posterUrl?.startsWith("/movekit/"));
    assert.ok(!asset.videoUrl?.includes("previews.movekit.com"));
    assert.ok(!asset.videoUrl?.includes("api.movekit.com"));

    // Confirmar que los archivos físicos existen en public/movekit/
    const videoFile = path.join(
      process.cwd(),
      "public",
      asset.videoUrl!.replace(/^\//, "")
    );
    const posterFile = path.join(
      process.cwd(),
      "public",
      asset.posterUrl!.replace(/^\//, "")
    );
    assert.ok(fs.existsSync(videoFile), `Falta video ${videoFile}`);
    assert.ok(fs.existsSync(posterFile), `Falta póster ${posterFile}`);
  }
});

test("MoveKitProviderCore devuelve fallback limpio para ejercicios personalizados o no licenciados", async () => {
  const provider = new MoveKitProviderCore();
  const asset = await provider.resolve({
    id: "custom-999",
    canonicalNameEn: "Custom Alien Squat Variation",
    movekitExerciseId: "non-existent-slug",
  });
  assert.equal(asset.source, "fallback");
  assert.equal(asset.videoUrl, null);
  assert.equal(asset.posterUrl, null);
});

test("MoveKitProviderCore soporta URL base de CDN externo configurable", async () => {
  const provider = new MoveKitProviderCore({
    cdnBaseUrl: "https://cdn.ejemplo.com/movekit/",
  });
  const asset = await provider.resolve({
    id: "hip-thrust",
    canonicalNameEn: "Barbell Hip Thrust",
    movekitExerciseId: "barbell-hip-thrust",
  });
  assert.equal(asset.source, "cdn");
  assert.ok(asset.videoUrl?.startsWith("https://cdn.ejemplo.com/movekit/"));
});

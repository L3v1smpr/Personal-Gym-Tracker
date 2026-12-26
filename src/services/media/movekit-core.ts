import fs from "node:fs";
import path from "node:path";
import type { ExerciseMediaAsset } from "@/types/workout";
import { normalizeSearch } from "@/lib/utils";
import {
  buildFallbackMediaAsset,
  type ExerciseMediaLookupInput,
  type ExerciseMediaProvider,
} from "@/services/media/types";

interface MoveKitCatalogFile {
  id: string;
  path: string;
  version?: string;
  sha256?: string;
  bytes?: number;
  mediaType?: string;
}

interface MoveKitCatalogEntry {
  id: string;
  slug: string;
  name: string;
  aliases?: string[];
  durationSeconds?: number;
  description?: string;
  instructions?: string[];
  commonMistakes?: string[];
  files?: {
    video?: MoveKitCatalogFile;
    poster?: MoveKitCatalogFile;
  };
}

interface MoveKitCatalogJson {
  exercises?: MoveKitCatalogEntry[];
}

export interface MoveKitCoreOptions {
  catalogPath?: string;
  cdnBaseUrl?: string | null;
}

/**
 * Núcleo desacoplado de MoveKitProvider.
 * Lee únicamente el manifiesto local `movekit/catalog.json` (nunca expone
 * previews con marca de agua ni llama a la API de MoveKit en tiempo de ejecución).
 */
export class MoveKitProviderCore implements ExerciseMediaProvider {
  readonly providerName = "movekit";
  private readonly catalogPath: string;
  private readonly cdnBaseUrl: string | null;
  private cachedAt = 0;
  private byId = new Map<string, MoveKitCatalogEntry>();
  private bySlug = new Map<string, MoveKitCatalogEntry>();
  private byName = new Map<string, MoveKitCatalogEntry>();

  constructor(options: MoveKitCoreOptions = {}) {
    this.catalogPath =
      options.catalogPath ?? path.join(process.cwd(), "movekit", "catalog.json");
    this.cdnBaseUrl = options.cdnBaseUrl
      ? options.cdnBaseUrl.replace(/\/$/, "")
      : null;
  }

  private ensureLoaded() {
    // Revalida en disco cada 60 segundos para captar actualizaciones tras movekit:sync
    if (this.cachedAt > 0 && Date.now() - this.cachedAt < 60_000) {
      return;
    }

    const nextById = new Map<string, MoveKitCatalogEntry>();
    const nextBySlug = new Map<string, MoveKitCatalogEntry>();
    const nextByName = new Map<string, MoveKitCatalogEntry>();

    try {
      if (fs.existsSync(this.catalogPath)) {
        const raw = fs.readFileSync(this.catalogPath, "utf8");
        const parsed = JSON.parse(raw) as MoveKitCatalogJson;
        for (const entry of parsed.exercises ?? []) {
          if (!entry.files?.video?.path && !entry.files?.poster?.path) {
            continue;
          }
          nextById.set(String(entry.id).trim(), entry);
          if (entry.slug) {
            nextBySlug.set(entry.slug.toLowerCase().trim(), entry);
          }
          if (entry.name) {
            nextByName.set(normalizeSearch(entry.name), entry);
          }
          for (const alias of entry.aliases ?? []) {
            nextByName.set(normalizeSearch(alias), entry);
          }
        }
      }
    } catch {
      // Si el catálogo no existe o es inválido, devolvemos fallback limpio sin romper la UI.
    }

    this.byId = nextById;
    this.bySlug = nextBySlug;
    this.byName = nextByName;
    this.cachedAt = Date.now();
  }

  private findEntry(input: ExerciseMediaLookupInput): MoveKitCatalogEntry | null {
    this.ensureLoaded();
    const rawKey = input.movekitExerciseId?.trim();
    if (rawKey) {
      const byExactId = this.byId.get(rawKey);
      if (byExactId) return byExactId;
      const byExactSlug = this.bySlug.get(rawKey.toLowerCase());
      if (byExactSlug) return byExactSlug;
    }

    if (input.canonicalNameEn) {
      const normalized = normalizeSearch(input.canonicalNameEn);
      const exact = this.byName.get(normalized);
      if (exact) return exact;
    }

    for (const alias of input.aliasesEn ?? []) {
      const normalized = normalizeSearch(alias);
      const matched = this.byName.get(normalized);
      if (matched) return matched;
    }

    return null;
  }

  private toPublicUrl(filePath: string | undefined): string | null {
    if (!filePath) return null;
    const filename = path.basename(filePath);
    if (!filename || filename.includes("..")) return null;
    if (this.cdnBaseUrl) {
      return `${this.cdnBaseUrl}/${encodeURIComponent(filename)}`;
    }
    return `/movekit/${encodeURIComponent(filename)}`;
  }

  async resolve(input: ExerciseMediaLookupInput): Promise<ExerciseMediaAsset> {
    const entry = this.findEntry(input);
    if (!entry) {
      return buildFallbackMediaAsset(input.id, this.providerName);
    }

    const videoUrl = this.toPublicUrl(entry.files?.video?.path);
    const posterUrl = this.toPublicUrl(entry.files?.poster?.path);

    if (!videoUrl && !posterUrl) {
      return buildFallbackMediaAsset(input.id, this.providerName);
    }

    return {
      exerciseId: input.id,
      provider: this.providerName,
      source: this.cdnBaseUrl ? "cdn" : "local",
      videoUrl,
      posterUrl,
      durationSeconds:
        typeof entry.durationSeconds === "number" ? entry.durationSeconds : null,
      externalId: String(entry.id),
      slug: entry.slug,
      description: entry.description ?? null,
      instructions: entry.instructions ?? [],
      commonMistakes: entry.commonMistakes ?? [],
    };
  }

  async resolveBatch(
    inputs: ExerciseMediaLookupInput[]
  ): Promise<Record<string, ExerciseMediaAsset>> {
    const results: Record<string, ExerciseMediaAsset> = {};
    for (const input of inputs) {
      results[input.id] = await this.resolve(input);
    }
    return results;
  }
}

import "server-only";
import { getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ExerciseMediaAsset } from "@/types/workout";
import { MoveKitProviderCore } from "@/services/media/movekit-core";
import type { ExerciseMediaLookupInput, ExerciseMediaProvider } from "@/services/media/types";

class MoveKitProvider implements ExerciseMediaProvider {
  readonly providerName = "movekit";
  private readonly core: MoveKitProviderCore;

  constructor() {
    const { movekitCdnBaseUrl } = getServerEnv();
    this.core = new MoveKitProviderCore({
      cdnBaseUrl: movekitCdnBaseUrl,
    });
  }

  async resolve(input: ExerciseMediaLookupInput): Promise<ExerciseMediaAsset> {
    const localAsset = await this.core.resolve(input);
    if (localAsset.source !== "fallback") {
      void this.persistCacheBestEffort(input.id, localAsset);
      return localAsset;
    }

    const cached = await this.readCacheBestEffort(input.id);
    if (cached && (cached.videoUrl || cached.posterUrl)) {
      return cached;
    }

    return localAsset;
  }

  async resolveBatch(
    inputs: ExerciseMediaLookupInput[]
  ): Promise<Record<string, ExerciseMediaAsset>> {
    const out: Record<string, ExerciseMediaAsset> = {};
    const unresolved: ExerciseMediaLookupInput[] = [];

    for (const input of inputs) {
      const localAsset = await this.core.resolve(input);
      if (localAsset.source !== "fallback") {
        out[input.id] = localAsset;
      } else {
        out[input.id] = localAsset;
        unresolved.push(input);
      }
    }

    if (unresolved.length > 0) {
      const cachedMap = await this.readCacheBatchBestEffort(
        unresolved.map((u) => u.id)
      );
      for (const item of unresolved) {
        const hit = cachedMap[item.id];
        if (hit && (hit.videoUrl || hit.posterUrl)) {
          out[item.id] = hit;
        }
      }
    }

    return out;
  }

  private async readCacheBestEffort(
    exerciseId: string
  ): Promise<ExerciseMediaAsset | null> {
    try {
      const admin = createAdminClient();
      if (!admin) return null;
      const { data } = await admin
        .from("exercise_media_cache")
        .select("*")
        .eq("exercise_id", exerciseId)
        .eq("provider", this.providerName)
        .eq("status", "ready")
        .maybeSingle();

      if (!data) return null;
      return {
        exerciseId,
        provider: data.provider,
        source: "cache",
        videoUrl: data.video_url,
        posterUrl: data.poster_url,
        durationSeconds: data.duration_seconds,
        externalId: data.external_id,
        slug: data.slug,
      };
    } catch {
      return null;
    }
  }

  private async readCacheBatchBestEffort(
    exerciseIds: string[]
  ): Promise<Record<string, ExerciseMediaAsset>> {
    const out: Record<string, ExerciseMediaAsset> = {};
    try {
      const admin = createAdminClient();
      if (!admin || exerciseIds.length === 0) return out;
      const { data } = await admin
        .from("exercise_media_cache")
        .select("*")
        .in("exercise_id", exerciseIds)
        .eq("provider", this.providerName)
        .eq("status", "ready");

      for (const row of data ?? []) {
        out[row.exercise_id] = {
          exerciseId: row.exercise_id,
          provider: row.provider,
          source: "cache",
          videoUrl: row.video_url,
          posterUrl: row.poster_url,
          durationSeconds: row.duration_seconds,
          externalId: row.external_id,
          slug: row.slug,
        };
      }
    } catch {
      // Best-effort
    }
    return out;
  }

  private async persistCacheBestEffort(
    exerciseId: string,
    asset: ExerciseMediaAsset
  ): Promise<void> {
    try {
      const admin = createAdminClient();
      if (!admin) return;
      await admin.from("exercise_media_cache").upsert(
        {
          exercise_id: exerciseId,
          provider: this.providerName,
          external_id: asset.externalId,
          slug: asset.slug,
          video_url: asset.videoUrl,
          poster_url: asset.posterUrl,
          duration_seconds: asset.durationSeconds,
          metadata_json: {
            source: asset.source,
            description: asset.description ?? null,
          },
          status: asset.videoUrl || asset.posterUrl ? "ready" : "missing",
          fetched_at: new Date().toISOString(),
        },
        { onConflict: "exercise_id,provider" }
      );
    } catch {
      // Nunca interrumpe la entrega de medios
    }
  }
}

let singletonProvider: ExerciseMediaProvider | null = null;

export function getExerciseMediaProvider(): ExerciseMediaProvider {
  if (!singletonProvider) {
    singletonProvider = new MoveKitProvider();
  }
  return singletonProvider;
}

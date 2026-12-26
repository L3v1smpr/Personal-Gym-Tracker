import type { ExerciseMediaAsset } from "@/types/workout";

export interface ExerciseMediaLookupInput {
  id: string;
  canonicalNameEn: string;
  aliasesEn?: string[];
  movekitExerciseId?: string | null;
}

export interface ExerciseMediaProvider {
  readonly providerName: string;
  resolve(input: ExerciseMediaLookupInput): Promise<ExerciseMediaAsset>;
  resolveBatch(
    inputs: ExerciseMediaLookupInput[]
  ): Promise<Record<string, ExerciseMediaAsset>>;
}

export function buildFallbackMediaAsset(
  exerciseId: string,
  provider = "movekit"
): ExerciseMediaAsset {
  return {
    exerciseId,
    provider,
    source: "fallback",
    videoUrl: null,
    posterUrl: null,
    durationSeconds: null,
    externalId: null,
    slug: null,
    description: null,
    instructions: [],
    commonMistakes: [],
  };
}

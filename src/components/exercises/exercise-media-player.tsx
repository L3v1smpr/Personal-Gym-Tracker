"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";
import type { ExerciseMediaAsset } from "@/types/workout";
import { AnatomicalFallback } from "@/components/exercises/anatomical-fallback";
import { cn } from "@/lib/utils";

const clientMediaCache = new Map<string, ExerciseMediaAsset>();

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface ExerciseMediaPlayerProps {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: string;
  secondaryMuscles?: string[];
  executionCues?: string[];
  anatomyReferenceUrl?: string | null;
  media?: ExerciseMediaAsset | null;
  compact?: boolean;
  showCuesInFallback?: boolean;
  priority?: boolean;
  className?: string;
}

export function ExerciseMediaPlayer({
  exerciseId,
  exerciseName,
  primaryMuscle,
  secondaryMuscles = [],
  executionCues = [],
  anatomyReferenceUrl,
  media: initialMedia,
  compact = false,
  showCuesInFallback = false,
  priority = false,
  className,
}: ExerciseMediaPlayerProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const reducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const [inView, setInView] = React.useState(priority);
  const [fetchedMap, setFetchedMap] = React.useState<
    Record<string, ExerciseMediaAsset | null>
  >({});
  const [errorUrl, setErrorUrl] = React.useState<string | null>(null);
  const [manualPlayingId, setManualPlayingId] = React.useState<string | null>(null);

  const cachedAsset = clientMediaCache.get(exerciseId);
  const asset =
    initialMedia ??
    (exerciseId in fetchedMap ? fetchedMap[exerciseId] : cachedAsset) ??
    null;
  const loading =
    !initialMedia &&
    !(exerciseId in fetchedMap) &&
    !cachedAsset &&
    (inView || priority);

  React.useEffect(() => {
    if (priority || inView) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [priority, inView]);

  React.useEffect(() => {
    if ((!inView && !priority) || initialMedia || clientMediaCache.has(exerciseId)) {
      return;
    }

    let cancelled = false;
    fetch(`/api/exercises/${encodeURIComponent(exerciseId)}/media`, {
      method: "GET",
    })
      .then((res) => (res.ok ? (res.json() as Promise<ExerciseMediaAsset>) : null))
      .then((data) => {
        if (cancelled) return;
        if (data) {
          clientMediaCache.set(exerciseId, data);
        }
        setFetchedMap((prev) => ({ ...prev, [exerciseId]: data }));
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedMap((prev) => ({ ...prev, [exerciseId]: null }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [exerciseId, inView, priority, initialMedia]);

  const manualPlaying = manualPlayingId === exerciseId;
  const toggleManualPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => undefined);
      setManualPlayingId(exerciseId);
    } else {
      video.pause();
      setManualPlayingId(null);
    }
  };

  const hasVideo = Boolean(asset?.videoUrl && errorUrl !== asset.videoUrl);
  const hasPoster = Boolean(asset?.posterUrl);
  const showLoopingVideo = hasVideo && (!reducedMotion || manualPlaying);

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      {loading ? (
        <div className="aspect-video w-full animate-pulse rounded-2xl border border-border bg-surface-elevated" />
      ) : hasVideo || hasPoster ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-[#f4f5f7]">
          {showLoopingVideo ? (
            <video
              ref={videoRef}
              src={asset?.videoUrl ?? undefined}
              poster={asset?.posterUrl ?? undefined}
              autoPlay
              loop
              muted
              playsInline
              preload={priority ? "auto" : "metadata"}
              disablePictureInPicture
              controlsList="nodownload noplaybackrate"
              onContextMenu={(e) => e.preventDefault()}
              onError={() => setErrorUrl(asset?.videoUrl ?? null)}
              aria-label={`Animación 3D de ${exerciseName}`}
              className="h-full w-full object-contain"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={asset?.posterUrl ?? undefined}
              alt={`Vista previa de ${exerciseName}`}
              loading={priority ? "eager" : "lazy"}
              className="h-full w-full object-contain"
            />
          )}

          {hasVideo && reducedMotion ? (
            <button
              type="button"
              onClick={toggleManualPlay}
              className="absolute bottom-3 right-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-black/75 px-3 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/90 cursor-pointer"
            >
              {manualPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pausar
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" /> Ver loop 3D
                </>
              )}
            </button>
          ) : null}

          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
            3D MoveKit
          </span>
        </div>
      ) : (
        <AnatomicalFallback
          exerciseName={exerciseName}
          primaryMuscle={primaryMuscle}
          secondaryMuscles={secondaryMuscles}
          executionCues={executionCues}
          anatomyReferenceUrl={anatomyReferenceUrl}
          compact={compact}
          showCues={showCuesInFallback}
        />
      )}
    </div>
  );
}

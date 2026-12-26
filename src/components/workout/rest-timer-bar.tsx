"use client";

import * as React from "react";
import { Pause, Play, SkipForward, Timer, Volume2, VolumeX } from "lucide-react";
import { formatDurationSeconds } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function playRestAlertBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Algunos navegadores bloquean audio si no hubo gesto previo
  }
}

interface RestTimerBarProps {
  totalSeconds: number;
  remainingSeconds: number;
  paused: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onTogglePause: () => void;
  onSkip: () => void;
}

export function RestTimerBar({
  totalSeconds,
  remainingSeconds,
  paused,
  soundEnabled,
  onToggleSound,
  onAdjust,
  onTogglePause,
  onSkip,
}: RestTimerBarProps) {
  const safeTotal = Math.max(1, totalSeconds);
  const progress = Math.max(
    0,
    Math.min(100, ((safeTotal - remainingSeconds) / safeTotal) * 100)
  );

  return (
    <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-accent/40 bg-surface/95 px-4 py-3 backdrop-blur-md md:bottom-0">
      <div className="mx-auto max-w-5xl space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Timer className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                {paused ? "Descanso en pausa" : "Descanso activo"}
              </p>
              <p className="text-xl font-bold leading-none text-accent tabular-nums">
                {formatDurationSeconds(remainingSeconds)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onAdjust(-15)}
              aria-label="Restar 15 segundos"
            >
              -15s
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => onAdjust(15)}
              aria-label="Sumar 15 segundos"
            >
              +15s
            </Button>
            <Button
              type="button"
              size="iconSm"
              variant="ghost"
              onClick={onTogglePause}
              aria-label={paused ? "Reanudar temporizador" : "Pausar temporizador"}
            >
              {paused ? (
                <Play className="h-4 w-4 fill-current" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </Button>
            <Button
              type="button"
              size="iconSm"
              variant="ghost"
              onClick={onToggleSound}
              aria-label={soundEnabled ? "Silenciar aviso" : "Activar sonido"}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-accent" />
              ) : (
                <VolumeX className="h-4 w-4 text-text-muted" />
              )}
            </Button>
            <Button type="button" size="sm" onClick={onSkip}>
              <SkipForward className="h-3.5 w-3.5" />
              Saltar
            </Button>
          </div>
        </div>
        <Progress value={progress} />
      </div>
    </div>
  );
}

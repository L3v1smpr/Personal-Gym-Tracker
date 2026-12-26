"use client";

import { ExternalLink, Info } from "lucide-react";
import { cn, sanitizeExternalUrl } from "@/lib/utils";

interface AnatomicalFallbackProps {
  exerciseName: string;
  primaryMuscle: string;
  secondaryMuscles?: string[];
  executionCues?: string[];
  anatomyReferenceUrl?: string | null;
  compact?: boolean;
  showCues?: boolean;
  className?: string;
}

function getMuscleState(
  muscleKey: string,
  primary: string,
  secondary: string[]
): "primary" | "secondary" | "idle" {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const p = norm(primary);
  const secs = secondary.map(norm);
  const k = norm(muscleKey);
  if (p.includes(k) || k.includes(p)) return "primary";
  if (secs.some((s) => s.includes(k) || k.includes(s))) return "secondary";
  return "idle";
}

function muscleFill(state: "primary" | "secondary" | "idle"): string {
  if (state === "primary") return "var(--accent)";
  if (state === "secondary") return "rgba(198, 241, 53, 0.36)";
  return "rgba(152, 162, 179, 0.22)";
}

function muscleStroke(state: "primary" | "secondary" | "idle"): string {
  if (state === "primary") return "var(--accent)";
  if (state === "secondary") return "rgba(198, 241, 53, 0.55)";
  return "rgba(152, 162, 179, 0.28)";
}

export function AnatomicalFallback({
  exerciseName,
  primaryMuscle,
  secondaryMuscles = [],
  executionCues = [],
  anatomyReferenceUrl,
  compact = false,
  showCues = false,
  className,
}: AnatomicalFallbackProps) {
  const safeUrl = sanitizeExternalUrl(anatomyReferenceUrl);
  const s = (key: string) => getMuscleState(key, primaryMuscle, secondaryMuscles);
  const cardio = s("cardio") === "primary";

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface-elevated",
        compact ? "p-3" : "p-4 sm:p-5",
        className
      )}
    >
      <div className={cn("flex items-center gap-4", compact ? "gap-3" : "gap-5")}>
        {/* Silueta anatómica frontal y posterior */}
        <div className={cn("shrink-0 flex items-center gap-2", compact ? "w-24" : "w-36 sm:w-44")}>
          <svg
            viewBox="0 0 110 210"
            className="h-auto w-1/2"
            role="img"
            aria-label={`Vista frontal resaltando ${primaryMuscle}`}
          >
            {/* Cabeza y cuello */}
            <circle cx="55" cy="20" r="13" fill="rgba(152,162,179,0.22)" />
            <rect x="49" y="33" width="12" height="9" rx="4" fill="rgba(152,162,179,0.2)" />
            {/* Hombros */}
            <ellipse
              cx="30"
              cy="52"
              rx="10"
              ry="10"
              fill={muscleFill(cardio ? "secondary" : s("hombros"))}
              stroke={muscleStroke(cardio ? "secondary" : s("hombros"))}
            />
            <ellipse
              cx="80"
              cy="52"
              rx="10"
              ry="10"
              fill={muscleFill(cardio ? "secondary" : s("hombros"))}
              stroke={muscleStroke(cardio ? "secondary" : s("hombros"))}
            />
            {/* Pecho */}
            <path
              d="M36 45 H74 L72 68 Q55 74 38 68 Z"
              fill={muscleFill(cardio ? "primary" : s("pecho"))}
              stroke={muscleStroke(cardio ? "primary" : s("pecho"))}
            />
            {/* Core / Abdomen */}
            <rect
              x="40"
              y="72"
              width="30"
              height="36"
              rx="7"
              fill={muscleFill(cardio ? "secondary" : s("core"))}
              stroke={muscleStroke(cardio ? "secondary" : s("core"))}
            />
            {/* Bíceps */}
            <rect
              x="18"
              y="62"
              width="12"
              height="28"
              rx="6"
              fill={muscleFill(s("biceps"))}
              stroke={muscleStroke(s("biceps"))}
            />
            <rect
              x="80"
              y="62"
              width="12"
              height="28"
              rx="6"
              fill={muscleFill(s("biceps"))}
              stroke={muscleStroke(s("biceps"))}
            />
            {/* Antebrazos */}
            <rect
              x="14"
              y="92"
              width="11"
              height="30"
              rx="5"
              fill={muscleFill(s("antebrazos"))}
              stroke={muscleStroke(s("antebrazos"))}
            />
            <rect
              x="85"
              y="92"
              width="11"
              height="30"
              rx="5"
              fill={muscleFill(s("antebrazos"))}
              stroke={muscleStroke(s("antebrazos"))}
            />
            {/* Cuádriceps */}
            <rect
              x="36"
              y="113"
              width="16"
              height="44"
              rx="7"
              fill={muscleFill(cardio ? "primary" : s("cuadriceps"))}
              stroke={muscleStroke(cardio ? "primary" : s("cuadriceps"))}
            />
            <rect
              x="58"
              y="113"
              width="16"
              height="44"
              rx="7"
              fill={muscleFill(cardio ? "primary" : s("cuadriceps"))}
              stroke={muscleStroke(cardio ? "primary" : s("cuadriceps"))}
            />
            {/* Gemelos */}
            <rect
              x="38"
              y="162"
              width="12"
              height="36"
              rx="6"
              fill={muscleFill(s("gemelos"))}
              stroke={muscleStroke(s("gemelos"))}
            />
            <rect
              x="60"
              y="162"
              width="12"
              height="36"
              rx="6"
              fill={muscleFill(s("gemelos"))}
              stroke={muscleStroke(s("gemelos"))}
            />
          </svg>

          <svg
            viewBox="0 0 110 210"
            className="h-auto w-1/2"
            role="img"
            aria-label={`Vista posterior resaltando ${primaryMuscle}`}
          >
            <circle cx="55" cy="20" r="13" fill="rgba(152,162,179,0.22)" />
            {/* Trapecio */}
            <path
              d="M40 36 H70 L78 50 H32 Z"
              fill={muscleFill(s("trapecio"))}
              stroke={muscleStroke(s("trapecio"))}
            />
            {/* Espalda */}
            <path
              d="M32 50 H78 L70 84 H40 Z"
              fill={muscleFill(s("espalda"))}
              stroke={muscleStroke(s("espalda"))}
            />
            {/* Lumbar */}
            <rect
              x="42"
              y="85"
              width="26"
              height="19"
              rx="5"
              fill={muscleFill(s("lumbar"))}
              stroke={muscleStroke(s("lumbar"))}
            />
            {/* Tríceps */}
            <rect
              x="18"
              y="58"
              width="12"
              height="30"
              rx="6"
              fill={muscleFill(s("triceps"))}
              stroke={muscleStroke(s("triceps"))}
            />
            <rect
              x="80"
              y="58"
              width="12"
              height="30"
              rx="6"
              fill={muscleFill(s("triceps"))}
              stroke={muscleStroke(s("triceps"))}
            />
            {/* Glúteos */}
            <rect
              x="36"
              y="106"
              width="38"
              height="20"
              rx="9"
              fill={muscleFill(cardio ? "secondary" : s("gluteos"))}
              stroke={muscleStroke(cardio ? "secondary" : s("gluteos"))}
            />
            {/* Isquiotibiales */}
            <rect
              x="36"
              y="128"
              width="16"
              height="32"
              rx="7"
              fill={muscleFill(cardio ? "primary" : s("isquiotibiales"))}
              stroke={muscleStroke(cardio ? "primary" : s("isquiotibiales"))}
            />
            <rect
              x="58"
              y="128"
              width="16"
              height="32"
              rx="7"
              fill={muscleFill(cardio ? "primary" : s("isquiotibiales"))}
              stroke={muscleStroke(cardio ? "primary" : s("isquiotibiales"))}
            />
            {/* Gemelos */}
            <rect
              x="38"
              y="164"
              width="12"
              height="34"
              rx="6"
              fill={muscleFill(s("gemelos"))}
              stroke={muscleStroke(s("gemelos"))}
            />
            <rect
              x="60"
              y="164"
              width="12"
              height="34"
              rx="6"
              fill={muscleFill(s("gemelos"))}
              stroke={muscleStroke(s("gemelos"))}
            />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-text-muted">
            <Info className="h-3.5 w-3.5 text-accent" />
            <span>Guía anatómica</span>
          </div>
          {!compact ? (
            <p className="text-sm font-semibold text-text-primary leading-snug">
              {exerciseName}
            </p>
          ) : null}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                {primaryMuscle}
              </span>
              {secondaryMuscles.slice(0, compact ? 2 : 4).map((m) => (
                <span
                  key={m}
                  className="inline-flex items-center rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-text-secondary"
                >
                  {m}
                </span>
              ))}
            </div>
            {!compact ? (
              <p className="text-xs text-text-muted leading-relaxed">
                Animación 3D no disponible en tu librería local actual. Usa el mapa
                muscular y los tips técnicos de referencia.
              </p>
            ) : null}
          </div>

          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
            >
              Referencia anatómica
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>
      </div>

      {showCues && executionCues.length > 0 ? (
        <ul className="mt-4 space-y-1.5 border-t border-border pt-3 text-xs text-text-secondary">
          {executionCues.slice(0, 3).map((cue, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="mt-0.5 font-semibold text-accent tabular-nums">
                {index + 1}.
              </span>
              <span className="leading-relaxed">{cue}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

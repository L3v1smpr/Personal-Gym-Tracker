import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-fg font-black">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2" y="10.5" width="20" height="3" rx="1.5" fill="currentColor" />
          <rect x="4" y="6.5" width="2.8" height="11" rx="1.2" fill="currentColor" />
          <rect x="7.5" y="4.5" width="3" height="15" rx="1.2" fill="currentColor" />
          <rect x="13.5" y="4.5" width="3" height="15" rx="1.2" fill="currentColor" />
          <rect x="17.2" y="6.5" width="2.8" height="11" rx="1.2" fill="currentColor" />
        </svg>
      </span>
      {!compact ? (
        <div className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-text-primary">
            FuerzaLog
          </span>
          <span className="text-[11px] font-medium text-text-muted">
            Sobrecarga progresiva
          </span>
        </div>
      ) : null}
    </div>
  );
}

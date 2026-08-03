import { cn } from "@/lib/utils";

type Props = {
  level: number;
  vertical?: boolean;
  className?: string;
  label?: string;
};

export function LevelMeter({ level, vertical, className, label }: Props) {
  const pct = Math.round(Math.min(1, Math.max(0, level)) * 100);
  const color =
    level > 0.9
      ? "bg-meter-peak"
      : level > 0.7
        ? "bg-meter-warn"
        : "bg-meter";

  if (vertical) {
    return (
      <div className={cn("flex flex-col items-center gap-1", className)}>
        {label ? (
          <span className="text-[10px] font-medium uppercase tracking-wider text-faint">
            {label}
          </span>
        ) : null}
        <div className="relative h-28 w-2.5 overflow-hidden rounded-full bg-surface-3">
          <div
            className={cn(
              "absolute bottom-0 left-0 right-0 rounded-full transition-[height] duration-75",
              color,
            )}
            style={{ height: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {label ? (
        <span className="w-8 text-[10px] font-medium uppercase tracking-wider text-faint">
          {label}
        </span>
      ) : null}
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full transition-[width] duration-75",
            color,
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

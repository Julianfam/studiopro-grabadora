import { useStudio } from "@/store/studio";
import { cn } from "@/lib/utils";

export function Tuner() {
  const pitch = useStudio((s) => s.pitch);
  const micReady = useStudio((s) => s.micReady);
  const inputLevel = useStudio((s) => s.inputLevel);

  const cents = pitch?.cents ?? 0;
  const inTune = pitch != null && Math.abs(cents) <= 5;
  // map cents -50..50 to -50%..50%
  const needle = Math.max(-50, Math.min(50, cents));

  return (
    <div className="flex flex-col items-center gap-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-[var(--shadow-panel)]">
      <div className="text-center">
        <p className="text-[11px] font-medium uppercase tracking-widest text-faint">
          Afinador cromático
        </p>
        <p className="mt-1 text-xs text-muted">
          Toca una nota limpia cerca del mic del móvil
        </p>
      </div>

      <div
        className={cn(
          "text-6xl font-medium tracking-tight tabular sm:text-7xl",
          inTune ? "text-meter" : "text-fg",
        )}
      >
        {pitch?.note ?? "—"}
      </div>

      <div className="w-full max-w-sm">
        <div className="relative h-3 rounded-full bg-surface-3">
          <div className="absolute inset-y-0 left-1/2 w-px bg-border-strong" />
          <div
            className={cn(
              "absolute top-1/2 size-4 -translate-y-1/2 rounded-full border-2 border-bg transition-transform duration-100",
              inTune ? "bg-meter" : "bg-accent",
            )}
            style={{
              left: `calc(50% + ${needle}%)`,
              transform: "translate(-50%, -50%)",
            }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[10px] tabular text-faint">
          <span>−50¢</span>
          <span className={inTune ? "text-meter" : "text-muted"}>
            {pitch ? `${cents > 0 ? "+" : ""}${cents} cents` : "silencio"}
          </span>
          <span>+50¢</span>
        </div>
      </div>

      <div className="text-center">
        <p className="text-2xl font-medium tabular text-muted">
          {pitch ? `${pitch.frequency.toFixed(1)} Hz` : "— Hz"}
        </p>
        {!micReady ? (
          <p className="mt-2 text-xs text-rec">Micrófono no disponible</p>
        ) : inputLevel.level < 0.02 ? (
          <p className="mt-2 text-xs text-muted">Esperando señal…</p>
        ) : null}
      </div>
    </div>
  );
}

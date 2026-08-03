import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudio } from "@/store/studio";
import { cn } from "@/lib/utils";

export function MetronomePanel() {
  const bpm = useStudio((s) => s.bpm);
  const beatsPerBar = useStudio((s) => s.beatsPerBar);
  const metronome = useStudio((s) => s.metronome);
  const countInBars = useStudio((s) => s.countInBars);
  const beatFlash = useStudio((s) => s.beatFlash);
  const setBpm = useStudio((s) => s.setBpm);
  const setBeatsPerBar = useStudio((s) => s.setBeatsPerBar);
  const setMetronome = useStudio((s) => s.setMetronome);
  const setCountInBars = useStudio((s) => s.setCountInBars);

  return (
    <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-4 shadow-[var(--shadow-panel)]">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium text-fg">Metrónomo</h2>
        <button
          type="button"
          role="switch"
          aria-checked={metronome}
          onClick={() => setMetronome(!metronome)}
          className={cn(
            "relative h-7 w-12 rounded-full transition-colors duration-150",
            metronome ? "bg-accent" : "bg-surface-3",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 size-6 rounded-full transition-transform duration-150",
              metronome
                ? "translate-x-5 bg-accent-fg"
                : "translate-x-0 bg-fg",
            )}
          />
        </button>
      </div>

      <div className="mb-4 flex justify-center gap-1.5">
        {Array.from({ length: beatsPerBar }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "size-2.5 rounded-full transition-colors duration-75",
              metronome && beatFlash === i
                ? i === 0
                  ? "bg-accent"
                  : "bg-wave-active"
                : "bg-surface-3",
            )}
          />
        ))}
      </div>

      <div className="flex items-center justify-center gap-4">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="rounded-full"
          onClick={() => setBpm(bpm - 1)}
          aria-label="Bajar BPM"
        >
          <Minus className="size-4" />
        </Button>
        <div className="text-center">
          <div className="text-3xl font-medium tabular tracking-tight text-fg">
            {bpm}
          </div>
          <div className="text-[10px] font-medium uppercase tracking-widest text-faint">
            BPM
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="rounded-full"
          onClick={() => setBpm(bpm + 1)}
          aria-label="Subir BPM"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <input
        type="range"
        min={40}
        max={240}
        value={bpm}
        onChange={(e) => setBpm(Number(e.target.value))}
        className="mt-3 w-full"
        aria-label="BPM"
      />

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-faint">
            Compás
          </span>
          <select
            value={beatsPerBar}
            onChange={(e) => setBeatsPerBar(Number(e.target.value))}
            className="h-10 rounded-[var(--radius-sm)] border border-border bg-surface-2 px-2 text-sm text-fg"
          >
            {[2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}/4
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-faint">
            Cuenta previa
          </span>
          <select
            value={countInBars}
            onChange={(e) => setCountInBars(Number(e.target.value))}
            className="h-10 rounded-[var(--radius-sm)] border border-border bg-surface-2 px-2 text-sm text-fg"
          >
            <option value={0}>Off</option>
            <option value={1}>1 compás</option>
            <option value={2}>2 compases</option>
          </select>
        </label>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GENERATOR_PRESETS,
  type GeneratorPreset,
} from "@/lib/audio/generate";
import { useStudio } from "@/store/studio";
import { cn } from "@/lib/utils";

export function GeneratorPanel() {
  const bpm = useStudio((s) => s.bpm);
  const beatsPerBar = useStudio((s) => s.beatsPerBar);
  const generating = useStudio((s) => s.generating);
  const generateTrack = useStudio((s) => s.generateTrack);
  const setTab = useStudio((s) => s.setTab);

  const [preset, setPreset] = useState<GeneratorPreset>("beat");
  const [bars, setBars] = useState(4);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-[var(--shadow-panel)]">
        <div className="mb-1 flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Wand2 className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-fg">Generador de pistas</h2>
            <p className="text-xs text-muted">
              Crea loops al BPM actual ({bpm}) y súmalos a la sesión
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {GENERATOR_PRESETS.map((p) => {
            const active = preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={cn(
                  "rounded-[var(--radius-md)] border px-3 py-3 text-left transition-colors",
                  active
                    ? "border-accent/50 bg-accent/10 shadow-[var(--shadow-glow)]"
                    : "border-border bg-surface-2 hover:border-border-strong",
                )}
              >
                <p
                  className={cn(
                    "text-sm font-medium",
                    active ? "text-accent" : "text-fg",
                  )}
                >
                  {p.name}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">
                  {p.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-faint">
            Duración
          </p>
          <div className="flex gap-2">
            {[2, 4, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setBars(n)}
                className={cn(
                  "h-10 flex-1 rounded-[var(--radius-sm)] border text-sm font-medium transition-colors",
                  bars === n
                    ? "border-accent/40 bg-accent text-accent-fg"
                    : "border-border bg-surface-2 text-muted hover:text-fg",
                )}
              >
                {n} compases
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          className="mt-5 w-full"
          disabled={generating}
          onClick={() =>
            void generateTrack({
              preset,
              bars,
              bpm,
              beatsPerBar,
            }).then((ok) => {
              if (ok) setTab("pistas");
            })
          }
        >
          <Sparkles className="size-4" />
          {generating ? "Generando…" : "Generar y añadir a sesión"}
        </Button>
      </div>

      <p className="px-1 text-center text-xs leading-relaxed text-muted">
        Ideal como base para overdub: genera un beat o pad, graba tu voz o
        instrumento encima y exporta el mix en WAV.
      </p>
    </div>
  );
}

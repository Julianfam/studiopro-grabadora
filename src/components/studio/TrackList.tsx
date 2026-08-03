import {
  Download,
  Headphones,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/utils";
import { useStudio } from "@/store/studio";
import { cn } from "@/lib/utils";

export function TrackList() {
  const tracks = useStudio((s) => s.tracks);
  const selectedTrackId = useStudio((s) => s.selectedTrackId);
  const selectTrack = useStudio((s) => s.selectTrack);
  const renameTrack = useStudio((s) => s.renameTrack);
  const setTrackGain = useStudio((s) => s.setTrackGain);
  const toggleMute = useStudio((s) => s.toggleMute);
  const toggleSolo = useStudio((s) => s.toggleSolo);
  const deleteTrack = useStudio((s) => s.deleteTrack);
  const downloadTrack = useStudio((s) => s.downloadTrack);
  const downloadMix = useStudio((s) => s.downloadMix);
  const exporting = useStudio((s) => s.exporting);
  const setTab = useStudio((s) => s.setTab);

  if (tracks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-xl)] border border-dashed border-border bg-surface/60 px-6 py-12 text-center shadow-[var(--shadow-panel)]">
        <div className="flex size-12 items-center justify-center rounded-full bg-accent/15 text-accent">
          <Headphones className="size-6" />
        </div>
        <p className="text-sm font-medium text-fg">Sin pistas todavía</p>
        <p className="max-w-xs text-xs leading-relaxed text-muted">
          Graba una toma o genera un beat, pad o melodía guía para empezar.
        </p>
        <Button type="button" size="sm" onClick={() => setTab("generar")}>
          <Sparkles className="size-3.5" />
          Abrir generador
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-fg">
          Pistas{" "}
          <span className="text-muted tabular">({tracks.length})</span>
        </h2>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setTab("generar")}
          >
            <Sparkles className="size-3.5" />
            Generar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => void downloadMix()}
          >
            <Download className="size-3.5" />
            Mix WAV
          </Button>
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-muted">
        En el móvil o en grok.me se abrirá el menú de compartir: elige{" "}
        <span className="text-fg">Guardar en Archivos</span> o{" "}
        <span className="text-fg">Descargar</span>.
      </p>

      <ul className="flex flex-col gap-2.5">
        {tracks.map((t) => {
          const selected = t.id === selectedTrackId;
          return (
            <li
              key={t.id}
              className={cn(
                "rounded-[var(--radius-lg)] border bg-surface p-3.5 shadow-[var(--shadow-panel)] transition-colors",
                selected ? "border-accent/35" : "border-border",
              )}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  className="mt-1 size-3.5 shrink-0 rounded-full ring-2 ring-bg"
                  style={{ background: t.color }}
                  aria-label="Seleccionar pista"
                  onClick={() => selectTrack(t.id)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      className="min-w-0 flex-1 bg-transparent text-sm font-medium text-fg outline-none placeholder:text-faint"
                      value={t.name}
                      onChange={(e) => renameTrack(t.id, e.target.value)}
                      onFocus={() => selectTrack(t.id)}
                      aria-label="Nombre de pista"
                    />
                    {t.generated ? (
                      <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">
                        gen
                      </span>
                    ) : null}
                    <span className="shrink-0 text-xs tabular text-muted">
                      {formatDuration(t.duration)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <Volume2 className="size-3.5 shrink-0 text-faint" />
                    <input
                      type="range"
                      min={0}
                      max={2}
                      step={0.01}
                      value={t.gain}
                      onChange={(e) =>
                        setTrackGain(t.id, Number(e.target.value))
                      }
                      className="h-1.5 w-full"
                      aria-label={`Volumen ${t.name}`}
                    />
                    <span className="w-10 text-right text-[11px] tabular text-muted">
                      {Math.round(t.gain * 100)}%
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={t.muted ? "danger" : "ghost"}
                      onClick={() => toggleMute(t.id)}
                      aria-pressed={t.muted}
                    >
                      {t.muted ? (
                        <VolumeX className="size-3.5" />
                      ) : (
                        <Volume2 className="size-3.5" />
                      )}
                      M
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={t.solo ? "default" : "ghost"}
                      onClick={() => toggleSolo(t.id)}
                      aria-pressed={t.solo}
                    >
                      S
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={exporting}
                      onClick={() => void downloadTrack(t.id)}
                    >
                      <Share2 className="size-3.5" />
                      Guardar WAV
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-rec hover:text-rec"
                      onClick={() => deleteTrack(t.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

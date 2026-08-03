import {
  Circle,
  Pause,
  Play,
  Square,
  Mic,
  MicOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";
import { useStudio } from "@/store/studio";
import { cn } from "@/lib/utils";

export function Transport() {
  const recording = useStudio((s) => s.recording);
  const playing = useStudio((s) => s.playing);
  const recordTime = useStudio((s) => s.recordTime);
  const playhead = useStudio((s) => s.playhead);
  const tracks = useStudio((s) => s.tracks);
  const countInRemaining = useStudio((s) => s.countInRemaining);
  const micReady = useStudio((s) => s.micReady);
  const toggleRecord = useStudio((s) => s.toggleRecord);
  const togglePlay = useStudio((s) => s.togglePlay);
  const stopAll = useStudio((s) => s.stopAll);

  const display = recording ? recordTime : playhead;
  const canPlay = tracks.length > 0 && !recording;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-baseline gap-3 tabular">
        <span
          className={cn(
            "text-4xl font-medium tracking-tight sm:text-5xl",
            recording ? "text-rec" : "text-fg",
          )}
        >
          {formatTime(display)}
        </span>
        {countInRemaining > 0 ? (
          <span className="rounded-full bg-surface-3 px-3 py-1 text-sm font-medium text-accent">
            Cuenta {countInRemaining}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="icon-lg"
          className="h-14 w-14 rounded-full"
          onClick={stopAll}
          disabled={!recording && !playing && playhead === 0}
          aria-label="Detener"
        >
          <Square className="size-5 fill-current" />
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="icon-lg"
          className="h-14 w-14 rounded-full"
          onClick={togglePlay}
          disabled={!canPlay}
          aria-label={playing ? "Pausa" : "Reproducir"}
        >
          {playing ? (
            <Pause className="size-6 fill-current" />
          ) : (
            <Play className="size-6 fill-current translate-x-0.5" />
          )}
        </Button>

        <Button
          type="button"
          variant={recording ? "rec" : "secondary"}
          size="icon-lg"
          className={cn(
            "h-16 w-16 rounded-full border-2",
            recording
              ? "border-rec animate-pulse"
              : "border-border-strong",
          )}
          onClick={() => void toggleRecord()}
          disabled={!micReady && !recording}
          aria-label={recording ? "Detener grabación" : "Grabar"}
        >
          {recording ? (
            <Square className="size-6 fill-current" />
          ) : micReady ? (
            <Circle className="size-7 fill-rec text-rec" />
          ) : (
            <MicOff className="size-6 text-muted" />
          )}
        </Button>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-muted">
        {micReady ? (
          <>
            <Mic className="size-3.5" />
            {recording
              ? "Grabando… toca el botón para parar"
              : tracks.length > 0
                ? "Listo · overdub con pistas anteriores"
                : "Listo para grabar con el mic del móvil"}
          </>
        ) : (
          <>
            <MicOff className="size-3.5" />
            Activa el micrófono para empezar
          </>
        )}
      </p>
    </div>
  );
}

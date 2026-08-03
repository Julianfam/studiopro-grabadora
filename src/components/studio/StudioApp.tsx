import { useEffect } from "react";
import {
  Disc3,
  Gauge,
  ListMusic,
  Mic2,
  Settings2,
  Sparkles,
} from "lucide-react";
import { LevelMeter } from "@/components/studio/LevelMeter";
import { Waveform } from "@/components/studio/Waveform";
import { Transport } from "@/components/studio/Transport";
import { TrackList } from "@/components/studio/TrackList";
import { MetronomePanel } from "@/components/studio/MetronomePanel";
import { Tuner } from "@/components/studio/Tuner";
import { SettingsPanel } from "@/components/studio/SettingsPanel";
import { GeneratorPanel } from "@/components/studio/GeneratorPanel";
import { Button } from "@/components/ui/button";
import { UserButton, SignedIn, SignedOut } from "@/lib/auth/gates";
import { authEnabled, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useStudio, type StudioTab } from "@/store/studio";
import { cn } from "@/lib/utils";

const TABS: { id: StudioTab; label: string; icon: typeof Mic2 }[] = [
  { id: "estudio", label: "Estudio", icon: Mic2 },
  { id: "pistas", label: "Pistas", icon: ListMusic },
  { id: "generar", label: "Generar", icon: Sparkles },
  { id: "afinador", label: "Afinar", icon: Gauge },
  { id: "ajustes", label: "Ajustes", icon: Settings2 },
];

export function StudioApp() {
  const init = useStudio((s) => s.init);
  const ready = useStudio((s) => s.ready);
  const micReady = useStudio((s) => s.micReady);
  const permissionError = useStudio((s) => s.permissionError);
  const tab = useStudio((s) => s.tab);
  const setTab = useStudio((s) => s.setTab);
  const sessionName = useStudio((s) => s.sessionName);
  const recording = useStudio((s) => s.recording);
  const waveform = useStudio((s) => s.waveform);
  const inputLevel = useStudio((s) => s.inputLevel);
  const tracks = useStudio((s) => s.tracks);
  const bpm = useStudio((s) => s.bpm);
  const metronome = useStudio((s) => s.metronome);
  const { user, isPending } = useCurrentUserState();

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col safe-pt">
      <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full border",
              recording
                ? "border-rec/40 bg-rec-soft text-rec"
                : "border-accent/30 bg-accent/15 text-accent",
            )}
          >
            <Disc3
              className={cn("size-4", recording && "animate-spin")}
              style={{ animationDuration: "3s" }}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">
              <span className="text-gradient-soft">StudioPro</span>
            </p>
            <p className="truncate text-[11px] text-muted">
              {user?.displayName
                ? user.displayName
                : sessionName}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {metronome ? (
            <span className="rounded-full border border-border bg-surface/80 px-2.5 py-1 text-[11px] font-medium tabular text-muted">
              {bpm} BPM
            </span>
          ) : null}
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-medium",
              micReady
                ? "bg-meter/15 text-meter"
                : "bg-rec-soft text-rec",
            )}
          >
            {micReady ? "MIC OK" : "SIN MIC"}
          </span>
          {!isPending ? (
            <>
              <SignedIn>
                <UserButton />
              </SignedIn>
              <SignedOut>
                {authEnabled ? (
                  <button
                    type="button"
                    onClick={() =>
                      void signIn("grok-x", { callbackURL: "/" })
                    }
                    className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-fg hover:border-accent/40"
                  >
                    X
                  </button>
                ) : null}
              </SignedOut>
            </>
          ) : null}
        </div>
      </header>

      <main className="flex flex-1 flex-col overflow-y-auto px-4 pb-32">
        {!ready ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-20">
            <div className="size-9 animate-pulse rounded-full bg-accent/25" />
            <p className="text-sm text-muted">Preparando tu estudio…</p>
          </div>
        ) : !micReady && tab === "estudio" ? (
          <MicGate error={permissionError} onRetry={() => void init()} />
        ) : null}

        {tab === "estudio" && micReady ? (
          <div className="flex flex-col gap-4 pt-2">
            <div
              className={cn(
                "relative overflow-hidden rounded-[var(--radius-xl)] border bg-surface shadow-[var(--shadow-panel)]",
                recording
                  ? "border-rec/40 shadow-[var(--shadow-glow)]"
                  : "border-border",
              )}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-accent/10 to-transparent" />
              <div className="relative flex items-stretch gap-3 p-3">
                <LevelMeter
                  vertical
                  level={inputLevel.level}
                  label="IN"
                  className="pt-1"
                />
                <div className="relative h-36 min-w-0 flex-1 sm:h-40">
                  <Waveform samples={waveform} active={recording} />
                  {recording ? (
                    <span className="absolute top-2 right-2 rounded-full bg-rec px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-fg">
                      REC
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="border-t border-border px-3 py-4">
                <Transport />
              </div>
            </div>

            <MetronomePanel />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setTab("generar")}
              >
                <Sparkles className="size-4 text-accent" />
                Generar base
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="flex-1"
                onClick={() => setTab("pistas")}
              >
                <ListMusic className="size-4" />
                Pistas ({tracks.length})
              </Button>
            </div>

            {tracks.length > 0 ? (
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-medium text-muted">
                    {tracks.length} pista{tracks.length === 1 ? "" : "s"} en
                    sesión
                  </p>
                  <button
                    type="button"
                    className="text-xs font-medium text-accent"
                    onClick={() => setTab("pistas")}
                  >
                    Ver y guardar
                  </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-select">
                  {tracks.map((t) => (
                    <div
                      key={t.id}
                      className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1"
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ background: t.color }}
                      />
                      <span className="max-w-[7rem] truncate text-xs text-fg">
                        {t.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "pistas" ? (
          <div className="pt-2">
            <TrackList />
          </div>
        ) : null}

        {tab === "generar" ? (
          <div className="pt-2">
            <GeneratorPanel />
          </div>
        ) : null}

        {tab === "afinador" ? (
          <div className="pt-2">
            <Tuner />
          </div>
        ) : null}

        {tab === "ajustes" ? (
          <div className="pt-2">
            <SettingsPanel />
          </div>
        ) : null}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border/80 bg-bg/90 backdrop-blur-md safe-pb">
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-0.5 px-1.5 pt-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-[var(--radius-sm)] px-0.5 py-2 text-[10px] font-medium transition-colors sm:text-[11px]",
                  active ? "text-fg" : "text-faint hover:text-muted",
                )}
              >
                <Icon
                  className={cn("size-5", active && "text-accent")}
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function MicGate({
  error,
  onRetry,
}: {
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-10 text-center">
      <div className="flex size-16 items-center justify-center rounded-full border border-accent/30 bg-accent/10 shadow-[var(--shadow-glow)]">
        <Mic2 className="size-7 text-accent" />
      </div>
      <div className="max-w-xs space-y-2">
        <h1 className="text-xl font-semibold tracking-tight text-fg">
          Tu móvil es el estudio
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Captura ideas con el micrófono, genera bases suaves y exporta todo en
          WAV. Comparte el enlace para que otras personas lo prueben.
        </p>
        {error ? (
          <p className="rounded-[var(--radius-md)] border border-rec/30 bg-rec-soft px-3 py-2 text-xs text-fg">
            {error}
          </p>
        ) : null}
      </div>
      <Button type="button" size="lg" onClick={onRetry} className="min-w-[12rem]">
        Activar micrófono
      </Button>
      <ul className="max-w-xs space-y-1 text-left text-xs text-muted">
        <li>· Overdub con metrónomo y cuenta previa</li>
        <li>· Generador de beats, pads y melodías</li>
        <li>· Guardar / compartir WAV en el móvil</li>
      </ul>
    </div>
  );
}

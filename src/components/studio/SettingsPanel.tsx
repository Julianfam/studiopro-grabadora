import { Button } from "@/components/ui/button";
import { useStudio } from "@/store/studio";
import { authEnabled, signIn } from "@/lib/auth/client";
import { SignedIn, SignedOut, UserButton } from "@/lib/auth/gates";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link2, Share2 } from "lucide-react";

function publicShareUrl(): string {
  const host = import.meta.env.VITE_PUBLIC_HOSTNAME as string | undefined;
  if (host) {
    const h = host.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${h}`;
  }
  if (typeof window !== "undefined") return window.location.href.split("?")[0] ?? window.location.origin;
  return "";
}

export function SettingsPanel() {
  const sessionName = useStudio((s) => s.sessionName);
  const setSessionName = useStudio((s) => s.setSessionName);
  const devices = useStudio((s) => s.devices);
  const selectedDeviceId = useStudio((s) => s.selectedDeviceId);
  const selectDevice = useStudio((s) => s.selectDevice);
  const refreshDevices = useStudio((s) => s.refreshDevices);
  const monitor = useStudio((s) => s.monitor);
  const setMonitor = useStudio((s) => s.setMonitor);
  const inputGain = useStudio((s) => s.inputGain);
  const setInputGain = useStudio((s) => s.setInputGain);
  const masterGain = useStudio((s) => s.masterGain);
  const setMasterGain = useStudio((s) => s.setMasterGain);
  const clearSession = useStudio((s) => s.clearSession);
  const permissionError = useStudio((s) => s.permissionError);
  const init = useStudio((s) => s.init);

  const shareUrl = publicShareUrl();
  const isGrokHost =
    typeof shareUrl === "string" &&
    (/grok\.me/i.test(shareUrl) || /grok-sandbox/i.test(shareUrl));

  async function shareApp() {
    const url = publicShareUrl();
    if (!url) {
      toast.message("Aún no hay enlace público. Publica la app desde Grok.");
      return;
    }
    try {
      if (navigator.share) {
        await navigator.share({
          title: "StudioPro",
          text: "Grabadora para músicos — entra con X",
          url,
        });
        return;
      }
    } catch {
      /* fallthrough */
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado", { description: url });
    } catch {
      toast.message(url);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="mb-3 text-sm font-medium text-fg">Cuenta y acceso</h2>
        <SignedIn>
          <div className="mb-3">
            <UserButton />
          </div>
        </SignedIn>
        <SignedOut>
          {authEnabled ? (
            <div className="mb-3 space-y-2">
              <p className="text-xs text-muted">
                Inicia con X para identificarte cuando compartas el estudio.
              </p>
              <Button
                type="button"
                className="w-full"
                onClick={() => void signIn("grok-x", { callbackURL: "/" })}
              >
                Iniciar con X
              </Button>
            </div>
          ) : null}
        </SignedOut>

        <div className="rounded-[var(--radius-md)] border border-border bg-surface-2 p-3">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-faint">
            <Link2 className="size-3.5" />
            Enlace público
          </p>
          <p className="break-all text-xs text-fg">
            {shareUrl || "Se asigna al publicar en grok.me"}
          </p>
          {isGrokHost ? (
            <p className="mt-1 text-[11px] text-meter">Listo para compartir</p>
          ) : (
            <p className="mt-1 text-[11px] text-muted">
              Al publicar desde Grok, este enlace será tu URL en grok.me.
            </p>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3 w-full"
            onClick={() => void shareApp()}
          >
            <Share2 className="size-3.5" />
            Compartir enlace
          </Button>
        </div>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="mb-3 text-sm font-medium text-fg">Sesión</h2>
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-faint">
            Nombre
          </span>
          <input
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            className="h-11 rounded-[var(--radius-sm)] border border-border bg-surface-2 px-3 text-sm text-fg outline-none focus:border-border-strong"
          />
        </label>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-fg">Entrada (móvil)</h2>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void refreshDevices()}
          >
            Actualizar
          </Button>
        </div>

        {permissionError ? (
          <div className="mb-3 rounded-[var(--radius-sm)] border border-rec/30 bg-rec-soft px-3 py-2 text-xs text-fg">
            {permissionError}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-2 w-full"
              onClick={() => void init()}
            >
              Reintentar micrófono
            </Button>
          </div>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-faint">
            Dispositivo
          </span>
          <select
            value={selectedDeviceId}
            onChange={(e) => void selectDevice(e.target.value)}
            className="h-11 rounded-[var(--radius-sm)] border border-border bg-surface-2 px-2 text-sm text-fg"
          >
            {devices.length === 0 ? (
              <option value="">Micrófono por defecto</option>
            ) : (
              devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Micrófono ${i + 1}`}
                </option>
              ))
            )}
          </select>
        </label>

        <div className="mt-4 space-y-3">
          <label className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-medium uppercase tracking-wider text-faint">
              <span>Ganancia de entrada</span>
              <span className="tabular text-muted">
                {Math.round(inputGain * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.01}
              value={inputGain}
              onChange={(e) => setInputGain(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-medium uppercase tracking-wider text-faint">
              <span>Volumen master</span>
              <span className="tabular text-muted">
                {Math.round(masterGain * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.01}
              value={masterGain}
              onChange={(e) => setMasterGain(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-fg">Monitor de entrada</p>
            <p className="text-xs text-muted">
              Escuchar el mic en vivo (cuidado con acople)
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={monitor}
            onClick={() => setMonitor(!monitor)}
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-full transition-colors",
              monitor ? "bg-accent" : "bg-surface-3",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0.5 size-6 rounded-full transition-transform",
                monitor
                  ? "translate-x-5 bg-accent-fg"
                  : "translate-x-0 bg-fg",
              )}
            />
          </button>
        </div>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="mb-2 text-sm font-medium text-fg">Consejos pro</h2>
        <ul className="list-inside list-disc space-y-1.5 text-xs leading-relaxed text-muted">
          <li>Usa auriculares para overdub sin acople.</li>
          <li>Acerca el móvil al instrumento o voz (15–30 cm).</li>
          <li>Comparte el enlace para que otras personas entren con X.</li>
          <li>Exporta a WAV para llevar las tomas a tu DAW.</li>
        </ul>
      </section>

      <Button type="button" variant="danger" onClick={clearSession}>
        Borrar todas las pistas
      </Button>
    </div>
  );
}

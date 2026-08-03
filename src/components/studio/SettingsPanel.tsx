import { Button } from "@/components/ui/button";
import { useStudio } from "@/store/studio";
import { cn } from "@/lib/utils";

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

  return (
    <div className="flex flex-col gap-4">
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
              className="w-full accent-[var(--color-accent)]"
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
              className="w-full accent-[var(--color-accent)]"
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
          <li>Desactiva el silencio / no molestar al grabar.</li>
          <li>Exporta a WAV para llevar las tomas a tu DAW.</li>
        </ul>
      </section>

      <Button type="button" variant="danger" onClick={clearSession}>
        Borrar todas las pistas
      </Button>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Mic2, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authEnabled, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const GUEST_KEY = "studiopro.guest-ok";

function publicShareUrl(): string {
  const host = import.meta.env.VITE_PUBLIC_HOSTNAME as string | undefined;
  if (host) {
    const h = host.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${h}`;
  }
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

/** Soft welcome: ask to sign in with X; guests can still use the studio. */
export function WelcomeGate({ children }: { children: React.ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  const [guest, setGuest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setGuest(window.sessionStorage.getItem(GUEST_KEY) === "1");
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const showGate = ready && !isPending && !user && !guest && authEnabled;

  async function continueWithX() {
    setBusy(true);
    try {
      await signIn("grok-x", { callbackURL: "/", errorCallbackURL: "/login" });
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "No se pudo abrir el inicio con X",
      );
      setBusy(false);
    }
  }

  function continueAsGuest() {
    try {
      window.sessionStorage.setItem(GUEST_KEY, "1");
    } catch {
      /* ignore */
    }
    setGuest(true);
  }

  async function shareApp() {
    const url = publicShareUrl();
    if (!url) {
      toast.message("Comparte el enlace desde el menú del navegador");
      return;
    }
    const payload = {
      title: "StudioPro — Grabadora para músicos",
      text: "Prueba StudioPro: graba, genera pistas y exporta WAV en el móvil. Entra con X.",
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
    } catch {
      /* fall through */
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado", { description: url });
    } catch {
      toast.message(url);
    }
  }

  if (!ready || isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="size-9 animate-pulse rounded-full bg-accent/25" />
      </div>
    );
  }

  if (showGate) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10 safe-pt safe-pb">
        <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-panel)]">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-full border border-accent/30 bg-accent/15 text-accent shadow-[var(--shadow-glow)]">
              <Mic2 className="size-8" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">
              <span className="text-gradient-soft">StudioPro</span>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Grabadora multipista para músicos. Entra con X para unirte, o
              explora como invitada — el estudio es público.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={busy}
              onClick={() => void continueWithX()}
            >
              <XLogo className="size-4" />
              {busy ? "Abriendo X…" : "Iniciar con X"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={continueAsGuest}
            >
              <Sparkles className="size-4 text-accent" />
              Continuar como invitada
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="default"
              className="w-full"
              onClick={() => void shareApp()}
            >
              <Share2 className="size-4" />
              Compartir enlace
            </Button>
          </div>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-faint">
            Al usar X se abre el login seguro de Grok. También puedes{" "}
            <Link
              to="/login"
              search={{ redirect: "/" }}
              className="text-accent underline-offset-2 hover:underline"
            >
              ver todas las opciones
            </Link>
            .
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      {children}
      {user || guest ? (
        <ShareFab onShare={() => void shareApp()} signedIn={!!user} />
      ) : null}
    </>
  );
}

function ShareFab({
  onShare,
  signedIn,
}: {
  onShare: () => void;
  signedIn: boolean;
}) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4",
        "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]",
      )}
    >
      <div className="pointer-events-auto flex max-w-lg flex-1 justify-end gap-2">
        {!signedIn && authEnabled ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="rounded-full shadow-[var(--shadow-panel)]"
            onClick={() => void signIn("grok-x", { callbackURL: "/" })}
          >
            <XLogo className="size-3.5" />
            Entrar con X
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="rounded-full shadow-[var(--shadow-panel)]"
          onClick={onShare}
          aria-label="Compartir StudioPro"
        >
          <Share2 className="size-3.5" />
          Compartir
        </Button>
      </div>
    </div>
  );
}

function XLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
    </svg>
  );
}

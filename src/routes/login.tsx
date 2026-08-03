import { createFileRoute, Link } from "@tanstack/react-router";
import { Mic2 } from "lucide-react";
import { useState } from "react";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  validateSearch: (search: Record<string, unknown>) => ({
    redirect:
      typeof search.redirect === "string" && search.redirect.startsWith("/")
        ? search.redirect
        : "/",
  }),
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const xProvider = GROK_PROVIDERS.find((p) => p.idp === "twitter");
  const others = GROK_PROVIDERS.filter((p) => p.idp !== "twitter");

  async function handleSignIn(providerId: string) {
    setBusy(providerId);
    setError(null);
    try {
      await signIn(providerId, {
        callbackURL: redirect,
        errorCallbackURL: "/login",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar sesión");
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10 safe-pt safe-pb">
      <div className="rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-panel)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-full border border-accent/30 bg-accent/15 text-accent shadow-[var(--shadow-glow)]">
            <Mic2 className="size-7" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            Entra a <span className="text-gradient-soft">StudioPro</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Inicia sesión para guardar tu identidad y compartir el estudio con
            otras músicas y músicos.
          </p>
        </div>

        {authEnabled ? (
          <div className="flex flex-col gap-3">
            {xProvider ? (
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={busy !== null}
                onClick={() => void handleSignIn(xProvider.providerId)}
              >
                <XLogo className="size-4" />
                {busy === xProvider.providerId
                  ? "Abriendo X…"
                  : "Continuar con X"}
              </Button>
            ) : null}

            {others.map((p) => (
              <Button
                key={p.providerId}
                type="button"
                variant="secondary"
                size="lg"
                className="w-full"
                disabled={busy !== null}
                onClick={() => void handleSignIn(p.providerId)}
              >
                {busy === p.providerId
                  ? `Abriendo ${p.label}…`
                  : `Continuar con ${p.label}`}
              </Button>
            ))}

            {error ? (
              <p className="rounded-[var(--radius-sm)] border border-rec/30 bg-rec-soft px-3 py-2 text-xs text-fg">
                {error}
              </p>
            ) : null}

            <p className="pt-1 text-center text-[11px] leading-relaxed text-faint">
              Al continuar aceptas el acceso de lectura básico del perfil para
              identificarte en StudioPro.
            </p>
          </div>
        ) : (
          <p className="text-center text-sm text-muted">
            El inicio de sesión está desactivado en este entorno.
          </p>
        )}

        <div className="mt-5 border-t border-border pt-4 text-center">
          <Link
            to="/"
            className={cn(
              "text-sm font-medium text-accent underline-offset-4 hover:underline",
            )}
          >
            Continuar como invitada
          </Link>
        </div>
      </div>
    </main>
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

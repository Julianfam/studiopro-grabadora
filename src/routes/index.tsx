import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { StudioApp } from "@/components/studio/StudioApp";
import { WelcomeGate } from "@/components/studio/WelcomeGate";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <ClientOnly
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-bg text-muted">
          <p className="text-sm">Cargando StudioPro…</p>
        </div>
      }
    >
      <WelcomeGate>
        <StudioApp />
      </WelcomeGate>
    </ClientOnly>
  );
}

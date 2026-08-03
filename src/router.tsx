import { createRouter, Link } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { AppErrorComponent } from "./lib/error-component";

export function getRouter() {
  const router = createRouter({
    routeTree,
    defaultPreload: "intent",
    defaultErrorComponent: AppErrorComponent,
    defaultNotFoundComponent: () => (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg px-6 text-center text-fg">
        <h1 className="text-lg font-semibold">Página no encontrada</h1>
        <Link
          to="/"
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg"
        >
          Ir al estudio
        </Link>
      </main>
    ),
    scrollRestoration: true,
  });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

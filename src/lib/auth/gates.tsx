import type { ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { authEnabled, signOut } from "./client";
import { useCurrentUser, useCurrentUserState } from "./use-current-user";

/** Where `RedirectToSignIn` sends signed-out visitors. */
export const SIGN_IN_PATH = "/login";

export function SignedIn({ children }: { children: ReactNode }) {
  const { user } = useCurrentUserState();
  return user ? <>{children}</> : null;
}

export function SignedOut({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  if (isPending || user) return null;
  return <>{children}</>;
}

export function RedirectToSignIn({ to = SIGN_IN_PATH }: { to?: string }) {
  return <Navigate to={to} />;
}

export function UserButton() {
  const user = useCurrentUser();
  if (!user) return null;
  const label = user.displayName ?? user.primaryEmail ?? "Cuenta";
  return (
    <div className="flex items-center gap-1.5">
      {user.profileImageUrl ? (
        <img
          src={user.profileImageUrl}
          alt=""
          className="h-7 w-7 rounded-full object-cover ring-1 ring-border"
        />
      ) : (
        <span className="grid h-7 w-7 place-items-center rounded-full bg-accent/20 text-[11px] font-medium text-accent">
          {label.charAt(0).toUpperCase()}
        </span>
      )}
      {authEnabled ? (
        <button
          type="button"
          onClick={() => void signOut()}
          className="text-[11px] font-medium text-muted underline-offset-2 hover:text-fg hover:underline"
        >
          Salir
        </button>
      ) : null}
    </div>
  );
}

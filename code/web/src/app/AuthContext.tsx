"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/api/endpoints";
import type { Role, User } from "@/api/schema";
import { getSession, setSession, subscribeSession } from "@/lib/utils/session";

interface AuthValue {
  status: "loading" | "anonymous" | "authenticated";
  user: User | null;
  signIn: (role: Role) => Promise<void>;
  signOut: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // `undefined` means "not known yet": the server cannot read sessionStorage.
  const session = useSyncExternalStore(subscribeSession, getSession, () => undefined);

  const value = useMemo<AuthValue>(
    () => ({
      status: session === undefined ? "loading" : session ? "authenticated" : "anonymous",
      user: session?.user ?? null,
      signIn: async (role) => {
        const next = await api.login(role);
        queryClient.clear();
        setSession(next);
      },
      signOut: () => {
        setSession(null);
        queryClient.clear();
      },
      updateUser: (user) => {
        const current = getSession();
        if (current) setSession({ ...current, user });
      },
    }),
    [session, queryClient],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

/** For screens behind ProtectedRoute, where a user is guaranteed. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error("No signed-in user");
  return user;
}

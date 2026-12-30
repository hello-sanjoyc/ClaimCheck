import { api } from "@/api/endpoints";
import type { Role } from "@/api/schema";
import { resetStore } from "@/lib/mock/store";
import { setSession } from "@/lib/utils/session";

export const FIXED_NOW = new Date("2026-03-18T10:00:00Z");

export async function signInAs(role: Role) {
  const session = await api.login(role);
  setSession(session);
  return session.user;
}

export const freshStore = () => resetStore(FIXED_NOW);

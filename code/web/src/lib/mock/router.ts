import type { User } from "@/api/schema";
import { can, type Permission } from "@/lib/utils/permissions";
import { HttpError } from "./errors";

export interface Context {
  params: Record<string, string>;
  query: Record<string, unknown>;
  body: unknown;
  user: User;
}

export interface Route {
  method: "get" | "post" | "patch" | "delete";
  path: string;
  permission?: Permission;
  status?: number;
  handler: (context: Context) => unknown;
}

function match(pattern: string, url: string): Record<string, string> | null {
  const expected = pattern.split("/");
  const actual = url.split("/");
  if (expected.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < expected.length; i++) {
    const part = expected[i] as string;
    const value = actual[i] as string;
    if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(value);
    else if (part !== value) return null;
  }
  return params;
}

export function dispatch(
  routes: Route[],
  request: { method: string; url: string; query: Record<string, unknown>; body: unknown; user: User | null },
): { status: number; data: unknown } {
  for (const route of routes) {
    if (route.method !== request.method) continue;
    const params = match(route.path, request.url);
    if (!params) continue;
    const isPublic = route.path === "/auth/login";
    if (!isPublic && !request.user) throw new HttpError(401, "Sign in to continue");
    if (route.permission && request.user && !can(request.user.role, route.permission)) {
      throw new HttpError(403, "Your role does not allow this action");
    }
    const data = route.handler({ params, query: request.query, body: request.body, user: request.user as User });
    return { status: route.status ?? 200, data };
  }
  throw new HttpError(404, `No mock route for ${request.method.toUpperCase()} ${request.url}`);
}

import type { AppealView, AuditList, Session, TariffItem } from "@/api/schema";
import {
  loginBodySchema,
  profileBodySchema,
  resolveAppealBodySchema,
  rulePatchSchema,
  tariffBodySchema,
  userPatchSchema,
} from "@/lib/schemas";
import { formatINR, toISODate } from "@/lib/utils/format";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { found, HttpError, parseBody } from "../errors";
import type { Route } from "../router";
import { audit, flagsOf, getStore, linesOf } from "../store";

function appeals(): AppealView[] {
  const store = getStore();
  return [...store.appeals]
    .sort((a, b) => b.raisedAt.localeCompare(a.raisedAt))
    .map((appeal) => {
      const flag = found(flagsOf(appeal.claimId).find((f) => f.id === appeal.flagId), "Flag");
      return {
        ...appeal,
        flag,
        hospitalName: store.hospitals.find((h) => h.id === appeal.hospitalId)?.name ?? "Unknown hospital",
        lineDescription: linesOf(appeal.claimId).find((l) => l.id === flag.billLineId)?.description ?? "",
        documentTitle: store.documents.find((d) => d.id === flag.documentId)?.title ?? "",
      };
    });
}

function auditList(query: Record<string, unknown>): AuditList {
  const text = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : "");
  const needle = text("search").trim().toLowerCase();
  const matches = getStore().audit.filter((event) => {
    const day = toISODate(new Date(event.at));
    return (
      (!text("actorId") || event.actorId === text("actorId")) &&
      (!text("action") || event.action === text("action")) &&
      (!needle || `${event.summary} ${event.entityId}`.toLowerCase().includes(needle)) &&
      (!text("from") || day >= text("from")) &&
      (!text("to") || day <= text("to"))
    );
  });
  const pageSize = 20;
  const page = Math.min(Math.max(1, Number(query.page) || 1), Math.max(1, Math.ceil(matches.length / pageSize)));
  return { items: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length, page, pageSize };
}

function assertUniqueCode(code: string, exceptId?: string) {
  if (getStore().tariffs.some((t) => t.code === code && t.id !== exceptId)) {
    const message = `Code ${code} is already in use`;
    throw new HttpError(422, message, { code: message });
  }
}

export const adminRoutes: Route[] = [
  {
    method: "post",
    path: "/auth/login",
    handler: ({ body }): Session => {
      const { role } = parseBody(loginBodySchema, body);
      const user = getStore().users.find((u) => u.role === role && u.active);
      if (!user) throw new HttpError(422, `There is no active ${ROLE_LABELS[role]} account`);
      audit(user, "signed_in", "user", user.id, `${user.name} signed in`);
      return { token: `mock-${user.id}`, user: { ...user } };
    },
  },
  { method: "get", path: "/users", handler: () => getStore().users },
  {
    method: "patch",
    path: "/users/:id",
    permission: "users:manage",
    handler: ({ params, body, user }) => {
      const target = found(getStore().users.find((u) => u.id === params.id), "User");
      if (target.id === user.id) throw new HttpError(422, "You cannot change your own role or access");
      Object.assign(target, parseBody(userPatchSchema, body));
      audit(user, "user_changed", "user", target.id, `${target.name} is now ${ROLE_LABELS[target.role]}, ${target.active ? "active" : "inactive"}`);
      return target;
    },
  },
  {
    method: "patch",
    path: "/me",
    handler: ({ body, user }) => {
      const target = found(getStore().users.find((u) => u.id === user.id), "User");
      Object.assign(target, parseBody(profileBodySchema, body));
      audit(target, "user_changed", "user", target.id, `${target.name} updated their profile`);
      return target;
    },
  },
  { method: "get", path: "/rules", handler: () => getStore().rules },
  {
    method: "patch",
    path: "/rules/:id",
    permission: "rules:manage",
    handler: ({ params, body, user }) => {
      const rule = found(getStore().rules.find((r) => r.id === params.id), "Rule");
      Object.assign(rule, parseBody(rulePatchSchema, body));
      audit(user, "rule_changed", "rule", rule.id, `${rule.name}: ${rule.enabled ? "enabled" : "disabled"}, threshold ${rule.threshold}`);
      return rule;
    },
  },
  { method: "get", path: "/tariffs", handler: () => getStore().tariffs },
  {
    method: "post",
    path: "/tariffs",
    permission: "rules:manage",
    status: 201,
    handler: ({ body, user }) => {
      const values = parseBody(tariffBodySchema, body);
      assertUniqueCode(values.code);
      const store = getStore();
      const next = Math.max(0, ...store.tariffs.map((t) => Number(t.id.slice(4)))) + 1;
      const item: TariffItem = { id: `tar-${next}`, ...values };
      store.tariffs.push(item);
      audit(user, "tariff_changed", "tariff", item.id, `Added ${item.code} at ${formatINR(item.ceiling)}`);
      return item;
    },
  },
  {
    method: "patch",
    path: "/tariffs/:id",
    permission: "rules:manage",
    handler: ({ params, body, user }) => {
      const item = found(getStore().tariffs.find((t) => t.id === params.id), "Tariff item");
      const values = parseBody(tariffBodySchema, body);
      assertUniqueCode(values.code, item.id);
      Object.assign(item, values);
      audit(user, "tariff_changed", "tariff", item.id, `Updated ${item.code} to ${formatINR(item.ceiling)}`);
      return item;
    },
  },
  {
    method: "delete",
    path: "/tariffs/:id",
    permission: "rules:manage",
    handler: ({ params, user }) => {
      const store = getStore();
      const item = found(store.tariffs.find((t) => t.id === params.id), "Tariff item");
      store.tariffs = store.tariffs.filter((t) => t.id !== item.id);
      audit(user, "tariff_changed", "tariff", item.id, `Removed ${item.code}`);
      return item;
    },
  },
  { method: "get", path: "/appeals", handler: () => appeals() },
  {
    method: "post",
    path: "/appeals/:id/resolve",
    permission: "appeal:resolve",
    handler: ({ params, body, user }) => {
      const store = getStore();
      const appeal = found(store.appeals.find((a) => a.id === params.id), "Appeal");
      if (appeal.outcome !== "pending") throw new HttpError(422, "This appeal is already resolved");
      const { outcome, response } = parseBody(resolveAppealBodySchema, body);
      Object.assign(appeal, { outcome, response, resolvedBy: user.name, resolvedAt: new Date().toISOString() });
      const flag = found(flagsOf(appeal.claimId).find((f) => f.id === appeal.flagId), "Flag");
      flag.reversedOnAppeal = outcome === "reversed";
      const claim = found(store.claims.find((c) => c.id === appeal.claimId), "Claim");
      if (store.appeals.every((a) => a.claimId !== claim.id || a.outcome !== "pending")) claim.status = "closed";
      audit(user, "appeal_resolved", "appeal", appeal.id, `Resolved appeal ${appeal.id} on ${claim.id}: ${outcome}`);
      return appeals().find((a) => a.id === appeal.id);
    },
  },
  { method: "get", path: "/audit", permission: "audit:view", handler: ({ query }) => auditList(query) },
];

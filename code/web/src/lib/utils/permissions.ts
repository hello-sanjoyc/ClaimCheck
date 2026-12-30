import type { Role } from "@/api/schema";

export type Permission =
  | "claim:upload"
  | "claim:decide"
  | "appeal:resolve"
  | "reports:view"
  | "audit:view"
  | "rules:manage"
  | "users:manage";

const GRANTS: Record<Role, Permission[]> = {
  reviewer: ["claim:upload", "claim:decide"],
  audit_lead: ["claim:upload", "claim:decide", "appeal:resolve", "reports:view", "audit:view"],
  admin: ["reports:view", "audit:view", "rules:manage", "users:manage"],
};

export const can = (role: Role, permission: Permission) => GRANTS[role].includes(permission);

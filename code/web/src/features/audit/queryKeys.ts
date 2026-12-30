import type { AuditParams } from "@/api/endpoints";

export const auditKeys = {
  all: ["audit"] as const,
  list: (params: AuditParams) => [...auditKeys.all, params] as const,
};

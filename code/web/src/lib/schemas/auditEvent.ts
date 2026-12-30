import { z } from "zod";
import { dateTimeSchema, idSchema } from "./common";
import { roleSchema } from "./user";

export const auditActionSchema = z.enum([
  "signed_in",
  "claim_uploaded",
  "claim_checked",
  "flag_decided",
  "claim_submitted",
  "appeal_resolved",
  "rule_changed",
  "tariff_changed",
  "user_changed",
]);

export const auditEventSchema = z.object({
  id: idSchema,
  at: dateTimeSchema,
  actorId: idSchema,
  actorName: z.string(),
  actorRole: roleSchema.nullable(),
  action: auditActionSchema,
  entityType: z.enum(["claim", "flag", "appeal", "rule", "tariff", "user"]),
  entityId: idSchema,
  summary: z.string(),
});

export const auditListSchema = z.object({
  items: z.array(auditEventSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
});

import { z } from "zod";
import { dateTimeSchema, flagTypeSchema, idSchema, moneySchema } from "./common";

export const severitySchema = z.enum(["low", "medium", "high", "critical"]);
export const flagDecisionSchema = z.enum(["pending", "upheld", "dismissed", "query_raised"]);

export const flagSchema = z.object({
  id: idSchema,
  claimId: idSchema,
  type: flagTypeSchema,
  severity: severitySchema,
  confidence: z.number().min(0).max(1),
  explanation: z.string(),
  billLineId: idSchema,
  documentId: idSchema,
  page: z.number().int().positive(),
  evidenceText: z.string().min(1),
  excessAmount: moneySchema,
  decision: flagDecisionSchema,
  reviewerNote: z.string().nullable(),
  decidedBy: z.string().nullable(),
  decidedAt: dateTimeSchema.nullable(),
  reversedOnAppeal: z.boolean(),
});

export const flagDecisionBodySchema = z
  .object({
    decision: flagDecisionSchema,
    note: z.string().trim().max(500).optional(),
  })
  .refine((body) => body.decision !== "dismissed" || (body.note?.length ?? 0) >= 5, {
    message: "Give a reason of at least 5 characters to dismiss a flag",
    path: ["note"],
  });

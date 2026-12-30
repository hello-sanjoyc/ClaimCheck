import { z } from "zod";
import { dateTimeSchema, idSchema } from "./common";
import { flagSchema } from "./flag";

export const appealOutcomeSchema = z.enum(["pending", "maintained", "reversed"]);

export const appealSchema = z.object({
  id: idSchema,
  claimId: idSchema,
  flagId: idSchema,
  hospitalId: idSchema,
  raisedAt: dateTimeSchema,
  dispute: z.string(),
  hospitalEvidence: z.string(),
  outcome: appealOutcomeSchema,
  response: z.string().nullable(),
  resolvedBy: z.string().nullable(),
  resolvedAt: dateTimeSchema.nullable(),
});

export const appealViewSchema = appealSchema.extend({
  hospitalName: z.string(),
  flag: flagSchema,
  lineDescription: z.string(),
  documentTitle: z.string(),
});

export const resolveAppealBodySchema = z.object({
  outcome: z.enum(["maintained", "reversed"]),
  response: z.string().trim().min(10, "Write a response of at least 10 characters").max(500),
});

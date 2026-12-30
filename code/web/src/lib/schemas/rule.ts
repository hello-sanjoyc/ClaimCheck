import { z } from "zod";
import { flagTypeSchema, idSchema } from "./common";

export const ruleSchema = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string(),
  flagType: flagTypeSchema,
  enabled: z.boolean(),
  thresholdKind: z.enum(["tolerance_percent", "min_excess_inr"]),
  threshold: z.number().nonnegative(),
});

export const rulePatchSchema = z
  .object({
    enabled: z.boolean(),
    threshold: z.number("Enter a number").min(0, "Cannot be negative").max(100_000, "Too large"),
  })
  .partial();

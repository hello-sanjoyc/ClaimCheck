import { z } from "zod";
import { idSchema, moneySchema } from "./common";

export const hospitalTierSchema = z.enum(["1", "2", "3"]);

export const hospitalSchema = z.object({
  id: idSchema,
  name: z.string(),
  city: z.string(),
  tier: hospitalTierSchema,
  network: z.enum(["in_network", "out_of_network"]),
  beds: z.number().int().positive(),
});

export const hospitalMetricsSchema = z.object({
  claimCount: z.number().int(),
  flagRate: z.number().min(0).max(1),
  excessAmount: moneySchema,
  excessPerClaim: moneySchema,
  upheldAmount: moneySchema,
  avgLengthOfStay: z.number().nonnegative(),
});

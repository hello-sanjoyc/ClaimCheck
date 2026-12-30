import { z } from "zod";
import { billLineCategorySchema, idSchema, moneySchema } from "./common";

export const billLineSchema = z.object({
  id: idSchema,
  claimId: idSchema,
  category: billLineCategorySchema,
  description: z.string(),
  quantity: z.number().positive(),
  unitPrice: moneySchema,
  amount: moneySchema,
  allowedCeiling: moneySchema.nullable(),
});

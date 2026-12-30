import { z } from "zod";
import { billLineCategorySchema, idSchema } from "./common";

export const tariffItemSchema = z.object({
  id: idSchema,
  code: z.string(),
  description: z.string(),
  category: billLineCategorySchema,
  ceiling: z.number().positive(),
});

export const tariffBodySchema = z.object({
  code: z.string().trim().regex(/^[A-Z]{3}-\d{3}$/, "Use the format MED-101"),
  description: z.string().trim().min(3, "Enter a description").max(80),
  category: billLineCategorySchema,
  ceiling: z.coerce.number("Enter a ceiling").positive("Must be above zero").max(1_000_000, "Too large"),
});

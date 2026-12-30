import { z } from "zod";

export const idSchema = z.string().min(1);
export const dateSchema = z.iso.date();
export const dateTimeSchema = z.iso.datetime();
export const moneySchema = z.number().nonnegative();

export const conditionSchema = z.enum(["dengue", "gastroenteritis", "cataract"]);
export const sexSchema = z.enum(["M", "F", "O"]);
export const billLineCategorySchema = z.enum(["medicine", "test", "room", "procedure", "consumable"]);
export const flagTypeSchema = z.enum([
  "diagnosis_mismatch",
  "billed_vs_administered",
  "billed_vs_documented",
  "price_above_ceiling",
  "duplicate",
]);

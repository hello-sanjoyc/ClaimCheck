import { z } from "zod";
import { idSchema } from "./common";

export const roleSchema = z.enum(["reviewer", "audit_lead", "admin"]);

export const userSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  email: z.email(),
  role: roleSchema,
  active: z.boolean(),
});

export const sessionSchema = z.object({
  token: z.string().min(1),
  user: userSchema,
});

export const loginBodySchema = z.object({ role: roleSchema });

export const profileBodySchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(80),
  email: z.email("Enter a valid email address"),
});

export const userPatchSchema = z
  .object({ role: roleSchema, active: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Nothing to change");

import { z } from "zod";
import { idSchema } from "./common";

export const documentTypeSchema = z.enum(["bill", "discharge_summary", "nursing_chart", "lab_report"]);

export const documentPageSchema = z.object({
  number: z.number().int().positive(),
  text: z.string(),
});

export const claimDocumentSchema = z.object({
  id: idSchema,
  claimId: idSchema,
  type: documentTypeSchema,
  title: z.string(),
  pages: z.array(documentPageSchema).min(1),
});

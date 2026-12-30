import { z } from "zod";
import { billLineSchema } from "./billLine";
import { conditionSchema, dateSchema, dateTimeSchema, idSchema, moneySchema, sexSchema } from "./common";
import { claimDocumentSchema } from "./document";
import { flagSchema } from "./flag";
import { hospitalSchema } from "./hospital";

export const claimStatusSchema = z.enum([
  "uploaded",
  "processing",
  "needs_review",
  "approved",
  "approved_with_deduction",
  "query_raised",
  "appealed",
  "closed",
]);

export const pipelineStageSchema = z.enum(["reading", "standardising", "checking", "ready"]);

export const claimSchema = z.object({
  id: idSchema,
  patient: z.object({ maskedName: z.string(), age: z.number().int(), sex: sexSchema }),
  policyNumber: z.string(),
  hospitalId: idSchema,
  condition: conditionSchema,
  diagnosis: z.object({ name: z.string(), icd10: z.string() }),
  admissionDate: dateSchema,
  dischargeDate: dateSchema,
  claimedAmount: moneySchema,
  status: claimStatusSchema,
  pipelineStage: pipelineStageSchema,
  riskScore: z.number().min(0).max(100),
  assignedReviewerId: idSchema.nullable(),
  receivedAt: dateTimeSchema,
  slaDueDate: dateSchema,
  reviewedAt: dateTimeSchema.nullable(),
  reviewMinutes: z.number().nonnegative().nullable(),
});

export const claimTotalsSchema = z.object({
  claimed: moneySchema,
  flagged: moneySchema,
  upheld: moneySchema,
  onHold: moneySchema,
  proposedPayable: moneySchema,
});

export const claimSummarySchema = claimSchema.extend({
  hospitalName: z.string(),
  reviewerName: z.string().nullable(),
  flagCount: z.number().int(),
  pendingFlagCount: z.number().int(),
  totals: claimTotalsSchema,
});

export const claimDetailSchema = z.object({
  claim: claimSummarySchema,
  hospital: hospitalSchema,
  billLines: z.array(billLineSchema),
  documents: z.array(claimDocumentSchema),
  flags: z.array(flagSchema),
});

export const claimListSchema = z.object({
  items: z.array(claimSummarySchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
});

export const riskBandSchema = z.enum(["low", "medium", "high"]);
export const claimSortSchema = z.enum([
  "id",
  "hospitalName",
  "claimedAmount",
  "riskScore",
  "status",
  "receivedAt",
  "slaDueDate",
]);

export const claimListParamsSchema = z.object({
  search: z.string().catch("").default(""),
  status: claimStatusSchema.optional().catch(undefined),
  hospitalId: z.string().optional().catch(undefined),
  condition: conditionSchema.optional().catch(undefined),
  risk: riskBandSchema.optional().catch(undefined),
  from: dateSchema.optional().catch(undefined),
  to: dateSchema.optional().catch(undefined),
  sort: claimSortSchema.catch("receivedAt").default("receivedAt"),
  order: z.enum(["asc", "desc"]).catch("desc").default("desc"),
  page: z.coerce.number().int().positive().catch(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).catch(10).default(10),
});

export const MIN_CLAIM_AMOUNT = 50_000;
export const MAX_CLAIM_AMOUNT = 2_000_000;

export const claimFormSchema = z
  .object({
    patientName: z.string().trim().min(3, "Enter the patient's name").max(60),
    age: z.coerce.number("Enter an age").int("Whole years only").min(1, "Enter an age from 1 to 110").max(110, "Enter an age from 1 to 110"),
    sex: sexSchema,
    policyNumber: z.string().trim().regex(/^DEMO-POL-\d{6}$/, "Use the format DEMO-POL-123456"),
    hospitalId: z.string().min(1, "Choose a hospital"),
    condition: conditionSchema,
    admissionDate: z.iso.date("Choose the admission date"),
    dischargeDate: z.iso.date("Choose the discharge date"),
    claimedAmount: z.coerce
      .number("Enter the claimed amount")
      .min(MIN_CLAIM_AMOUNT, "Minimum claim is ₹50,000")
      .max(MAX_CLAIM_AMOUNT, "Maximum claim is ₹20,00,000"),
  })
  .refine((v) => v.dischargeDate >= v.admissionDate, {
    message: "Discharge cannot be before admission",
    path: ["dischargeDate"],
  })
  .refine((v) => (Date.parse(v.dischargeDate) - Date.parse(v.admissionDate)) / 86_400_000 <= 30, {
    message: "Stays longer than 30 days are not supported",
    path: ["dischargeDate"],
  });

export const createClaimBodySchema = z.object({
  details: claimFormSchema,
  fileNames: z.array(z.string().min(1)).min(1, "Attach at least one file"),
});

export const submitClaimBodySchema = z.object({ reviewSeconds: z.number().nonnegative() });

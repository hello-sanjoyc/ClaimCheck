import { z } from "zod";
import { claimStatusSchema, claimSummarySchema } from "./claim";
import { conditionSchema, flagTypeSchema, idSchema, moneySchema } from "./common";
import { hospitalMetricsSchema, hospitalSchema } from "./hospital";

export const dashboardSchema = z.object({
  kpis: z.object({
    awaitingReview: z.number().int(),
    claimedValue: moneySchema,
    excessIdentified: moneySchema,
    excessUpheld: moneySchema,
    avgReviewMinutes: z.number().nonnegative(),
    slaBreaches: z.number().int(),
  }),
  weekly: z.array(z.object({ weekStart: z.iso.date(), claims: z.number().int(), flags: z.number().int() })),
  excessByFlagType: z.array(z.object({ flagType: flagTypeSchema, amount: moneySchema })),
  statusSplit: z.array(z.object({ status: claimStatusSchema, count: z.number().int() })),
  myQueue: z.array(claimSummarySchema),
});

export const hospitalWithMetricsSchema = hospitalSchema.extend({ metrics: hospitalMetricsSchema });

export const hospitalDetailSchema = z.object({
  hospital: hospitalSchema,
  metrics: hospitalMetricsSchema,
  peers: hospitalMetricsSchema,
  excessByFlagType: z.array(z.object({ flagType: flagTypeSchema, hospital: moneySchema, peers: moneySchema })),
  recentClaims: z.array(claimSummarySchema),
});

export const reportSchema = z.object({
  totalUpheld: moneySchema,
  falsePositiveRate: z.number().min(0).max(1),
  decidedFlags: z.number().int(),
  byMonth: z.array(z.object({ month: z.string(), amount: moneySchema })),
  byHospital: z.array(z.object({ hospitalId: idSchema, hospitalName: z.string(), amount: moneySchema })),
  byCondition: z.array(z.object({ condition: conditionSchema, amount: moneySchema })),
  byFlagType: z.array(
    z.object({
      flagType: flagTypeSchema,
      amount: moneySchema,
      decided: z.number().int(),
      dismissed: z.number().int(),
    }),
  ),
  productivity: z.array(
    z.object({
      userId: idSchema,
      name: z.string(),
      claimsReviewed: z.number().int(),
      flagsDecided: z.number().int(),
      avgReviewMinutes: z.number().nonnegative(),
      upheldAmount: moneySchema,
    }),
  ),
});

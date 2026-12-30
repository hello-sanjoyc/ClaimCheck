import type {
  Claim,
  Dashboard,
  Flag,
  FlagType,
  HospitalDetail,
  HospitalMetrics,
  HospitalWithMetrics,
  Report,
} from "@/api/schema";
import { claimStatusSchema, conditionSchema, flagTypeSchema } from "@/lib/schemas";
import { computeClaimTotals, identifiedExcess, isSubmitted } from "@/lib/utils/claimTotals";
import { addDays, lengthOfStay, toISODate } from "@/lib/utils/format";
import { found } from "../errors";
import type { Route } from "../router";
import { flagsOf, getStore, linesOf, summarise } from "../store";

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const average = (values: number[]) => (values.length ? sum(values) / values.length : 0);

/** Verified savings: upheld, submitted, and not reversed on appeal. */
function upheldOf(claim: Claim): number {
  if (!isSubmitted(claim.status)) return 0;
  return computeClaimTotals(claim.claimedAmount, linesOf(claim.id), flagsOf(claim.id)).upheld;
}

const identifiedOf = (claim: Claim) => identifiedExcess(linesOf(claim.id), flagsOf(claim.id));

const verifiedFlag = (flag: Flag) => flag.decision === "upheld" && !flag.reversedOnAppeal;

function isBreach(claim: Claim, today: string): boolean {
  const finished = claim.reviewedAt ? toISODate(new Date(claim.reviewedAt)) : today;
  return finished > claim.slaDueDate;
}

function weekStart(value: string | Date): string {
  const date = new Date(value);
  return toISODate(addDays(date, -((date.getDay() + 6) % 7)));
}

function dashboard(userId: string): Dashboard {
  const { claims } = getStore();
  const today = toISODate(new Date());
  const reviewMinutes = claims.flatMap((c) => (c.reviewMinutes === null ? [] : [c.reviewMinutes]));
  const weeks = Array.from({ length: 8 }, (_, i) => weekStart(addDays(new Date(), -7 * (7 - i))));
  const allFlags = claims.flatMap((c) => flagsOf(c.id));

  return {
    kpis: {
      awaitingReview: claims.filter((c) => c.status === "needs_review").length,
      claimedValue: sum(claims.map((c) => c.claimedAmount)),
      excessIdentified: sum(claims.map(identifiedOf)),
      excessUpheld: sum(claims.map(upheldOf)),
      avgReviewMinutes: Math.round(average(reviewMinutes) * 10) / 10,
      slaBreaches: claims.filter((c) => isBreach(c, today)).length,
    },
    weekly: weeks.map((week) => {
      const inWeek = claims.filter((c) => weekStart(c.receivedAt) === week);
      return { weekStart: week, claims: inWeek.length, flags: sum(inWeek.map((c) => flagsOf(c.id).length)) };
    }),
    excessByFlagType: flagTypeSchema.options.map((flagType) => ({
      flagType,
      amount: sum(allFlags.filter((f) => f.type === flagType).map((f) => f.excessAmount)),
    })),
    statusSplit: claimStatusSchema.options
      .map((status) => ({ status, count: claims.filter((c) => c.status === status).length }))
      .filter((entry) => entry.count > 0),
    myQueue: claims
      .filter((c) => c.assignedReviewerId === userId && (c.status === "needs_review" || c.status === "query_raised"))
      .sort((a, b) => a.slaDueDate.localeCompare(b.slaDueDate))
      .slice(0, 8)
      .map(summarise),
  };
}

function metrics(claims: Claim[]): HospitalMetrics {
  const checked = claims.filter((c) => linesOf(c.id).length > 0);
  const lines = checked.flatMap((c) => linesOf(c.id));
  const flaggedLines = new Set(checked.flatMap((c) => flagsOf(c.id).map((f) => f.billLineId)));
  const excess = sum(checked.map(identifiedOf));
  return {
    claimCount: claims.length,
    flagRate: lines.length ? flaggedLines.size / lines.length : 0,
    excessAmount: excess,
    excessPerClaim: checked.length ? Math.round(excess / checked.length) : 0,
    upheldAmount: sum(claims.map(upheldOf)),
    avgLengthOfStay:
      Math.round(average(claims.map((c) => lengthOfStay(c.admissionDate, c.dischargeDate))) * 10) / 10,
  };
}

function hospitals(): HospitalWithMetrics[] {
  const store = getStore();
  return store.hospitals.map((h) => ({ ...h, metrics: metrics(store.claims.filter((c) => c.hospitalId === h.id)) }));
}

function hospitalDetail(id: string): HospitalDetail {
  const store = getStore();
  const hospital = found(store.hospitals.find((h) => h.id === id), "Hospital");
  const own = store.claims.filter((c) => c.hospitalId === id);
  const others = store.claims.filter((c) => c.hospitalId !== id);
  const peerCount = Math.max(1, store.hospitals.length - 1);
  const peerMetrics = metrics(others);
  const excessFor = (claims: Claim[], type: FlagType) =>
    sum(claims.flatMap((c) => flagsOf(c.id)).filter((f) => f.type === type).map((f) => f.excessAmount));

  return {
    hospital,
    metrics: metrics(own),
    // Totals are averaged per peer hospital so they compare like with like.
    peers: {
      ...peerMetrics,
      claimCount: Math.round(peerMetrics.claimCount / peerCount),
      excessAmount: Math.round(peerMetrics.excessAmount / peerCount),
      upheldAmount: Math.round(peerMetrics.upheldAmount / peerCount),
    },
    excessByFlagType: flagTypeSchema.options.map((flagType) => ({
      flagType,
      hospital: excessFor(own, flagType),
      peers: Math.round(excessFor(others, flagType) / peerCount),
    })),
    recentClaims: [...own]
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
      .slice(0, 8)
      .map(summarise),
  };
}

function report(): Report {
  const store = getStore();
  const submitted = store.claims.filter((c) => isSubmitted(c.status));
  const flags = submitted.flatMap((c) => flagsOf(c.id));
  const decided = flags.filter((f) => f.decision === "upheld" || f.decision === "dismissed");
  const months = [...new Set(submitted.flatMap((c) => (c.reviewedAt ? [c.reviewedAt.slice(0, 7)] : [])))].sort();
  const upheldFor = (claims: Claim[]) => sum(claims.map(upheldOf));

  return {
    totalUpheld: upheldFor(submitted),
    falsePositiveRate: decided.length ? decided.filter((f) => f.decision === "dismissed").length / decided.length : 0,
    decidedFlags: decided.length,
    byMonth: months.map((month) => ({
      month,
      amount: upheldFor(submitted.filter((c) => c.reviewedAt?.startsWith(month))),
    })),
    byHospital: store.hospitals
      .map((h) => ({
        hospitalId: h.id,
        hospitalName: h.name,
        amount: upheldFor(submitted.filter((c) => c.hospitalId === h.id)),
      }))
      .sort((a, b) => b.amount - a.amount),
    byCondition: conditionSchema.options.map((condition) => ({
      condition,
      amount: upheldFor(submitted.filter((c) => c.condition === condition)),
    })),
    byFlagType: flagTypeSchema.options.map((flagType) => {
      const ofType = decided.filter((f) => f.type === flagType);
      return {
        flagType,
        amount: sum(ofType.filter(verifiedFlag).map((f) => f.excessAmount)),
        decided: ofType.length,
        dismissed: ofType.filter((f) => f.decision === "dismissed").length,
      };
    }),
    productivity: store.users
      .filter((u) => u.role !== "admin" && u.active)
      .map((u) => {
        const claims = submitted.filter((c) => c.assignedReviewerId === u.id);
        return {
          userId: u.id,
          name: u.name,
          claimsReviewed: claims.length,
          flagsDecided: flags.filter((f) => f.decidedBy === u.name).length,
          avgReviewMinutes:
            Math.round(average(claims.flatMap((c) => (c.reviewMinutes === null ? [] : [c.reviewMinutes]))) * 10) / 10,
          upheldAmount: upheldFor(claims),
        };
      })
      .sort((a, b) => b.claimsReviewed - a.claimsReviewed),
  };
}

export const analyticsRoutes: Route[] = [
  { method: "get", path: "/dashboard", handler: ({ user }) => dashboard(user.id) },
  { method: "get", path: "/hospitals", handler: () => hospitals() },
  { method: "get", path: "/hospitals/:id", handler: ({ params }) => hospitalDetail(params.id as string) },
  { method: "get", path: "/reports", permission: "reports:view", handler: () => report() },
];

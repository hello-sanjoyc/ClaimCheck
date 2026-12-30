import type { Claim, ClaimDetail, ClaimList, ClaimSort, ClaimSummary, PipelineStage } from "@/api/schema";
import {
  claimListParamsSchema,
  createClaimBodySchema,
  flagDecisionBodySchema,
  submitClaimBodySchema,
} from "@/lib/schemas";
import { isOpenForDecisions, reviewOutcome, riskBand } from "@/lib/utils/claimTotals";
import { addDays, formatINR, toISODate } from "@/lib/utils/format";
import { DECISION_LABELS, FLAG_TYPE_LABELS, STATUS_LABELS } from "@/lib/utils/labels";
import { DIAGNOSES, generateClaimContent } from "../content";
import { found, HttpError, parseBody } from "../errors";
import { riskScore } from "../risk";
import { createRng } from "../rng";
import type { Route } from "../router";
import { maskName } from "../seed";
import { audit, flagsOf, getStore, linesOf, summarise } from "../store";

const findClaim = (id: string) => found(getStore().claims.find((c) => c.id === id), `Claim ${id}`);
const claimNumber = (claim: Claim) => Number(claim.id.replace(/\D/g, ""));

function detail(claim: Claim): ClaimDetail {
  const store = getStore();
  return {
    claim: summarise(claim),
    hospital: found(store.hospitals.find((h) => h.id === claim.hospitalId), "Hospital"),
    billLines: linesOf(claim.id),
    documents: store.documents.filter((d) => d.claimId === claim.id),
    flags: flagsOf(claim.id),
  };
}

/** Deterministic for a given claim number, rules and tariffs. */
function runChecks(claim: Claim) {
  const store = getStore();
  const seed = claimNumber(claim) * 7919;
  return generateClaimContent({
    claim,
    hospitalName: found(store.hospitals.find((h) => h.id === claim.hospitalId), "Hospital").name,
    flagCount: 2 + (claimNumber(claim) % 3),
    rules: store.rules,
    tariffs: store.tariffs,
    rng: createRng(seed),
    claimedAmount: claim.claimedAmount,
  });
}

function sortValue(claim: ClaimSummary, sort: ClaimSort): string | number {
  return sort === "status" ? STATUS_LABELS[claim.status] : claim[sort];
}

function list(query: Record<string, unknown>): ClaimList {
  const params = claimListParamsSchema.parse(query);
  const needle = params.search.trim().toLowerCase();

  const matches = getStore()
    .claims.map(summarise)
    .filter((c) => {
      const received = toISODate(new Date(c.receivedAt));
      return (
        (!needle ||
          [c.id, c.patient.maskedName, c.policyNumber, c.hospitalName].some((v) => v.toLowerCase().includes(needle))) &&
        (!params.status || c.status === params.status) &&
        (!params.hospitalId || c.hospitalId === params.hospitalId) &&
        (!params.condition || c.condition === params.condition) &&
        (!params.risk || (c.pipelineStage === "ready" && riskBand(c.riskScore) === params.risk)) &&
        (!params.from || received >= params.from) &&
        (!params.to || received <= params.to)
      );
    });

  const direction = params.order === "asc" ? 1 : -1;
  matches.sort((a, b) => {
    const left = sortValue(a, params.sort);
    const right = sortValue(b, params.sort);
    const compared =
      typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
    return compared === 0 ? a.id.localeCompare(b.id) : compared * direction;
  });

  const lastPage = Math.max(1, Math.ceil(matches.length / params.pageSize));
  const page = Math.min(params.page, lastPage);
  return {
    items: matches.slice((page - 1) * params.pageSize, page * params.pageSize),
    total: matches.length,
    page,
    pageSize: params.pageSize,
  };
}

const NEXT_STAGE: Record<PipelineStage, PipelineStage | null> = {
  reading: "standardising",
  standardising: "checking",
  checking: "ready",
  ready: null,
};

export const claimRoutes: Route[] = [
  { method: "get", path: "/claims", handler: ({ query }) => list(query) },
  { method: "get", path: "/claims/:id", handler: ({ params }) => detail(findClaim(params.id as string)) },
  {
    method: "post",
    path: "/claims",
    permission: "claim:upload",
    status: 201,
    handler: ({ body, user }) => {
      const { details } = parseBody(createClaimBodySchema, body);
      const store = getStore();
      found(store.hospitals.find((h) => h.id === details.hospitalId), "Hospital");
      const now = new Date();
      const number = Math.max(...store.claims.map(claimNumber)) + 1;
      const claim: Claim = {
        id: `CLM-${number}`,
        patient: { maskedName: maskName(details.patientName), age: details.age, sex: details.sex },
        policyNumber: details.policyNumber,
        hospitalId: details.hospitalId,
        condition: details.condition,
        diagnosis: DIAGNOSES[details.condition],
        admissionDate: details.admissionDate,
        dischargeDate: details.dischargeDate,
        claimedAmount: details.claimedAmount,
        status: "uploaded",
        pipelineStage: "reading",
        riskScore: 0,
        assignedReviewerId: user.id,
        receivedAt: now.toISOString(),
        slaDueDate: toISODate(addDays(now, 5)),
        reviewedAt: null,
        reviewMinutes: null,
      };
      const { total } = runChecks(claim);
      if (total > claim.claimedAmount) {
        const message = `The itemised bill for this stay comes to ${formatINR(total)}. Enter at least that amount.`;
        throw new HttpError(422, message, { "details.claimedAmount": message });
      }
      store.claims.push(claim);
      audit(user, "claim_uploaded", "claim", claim.id, `Uploaded ${claim.id}`);
      return summarise(claim);
    },
  },
  {
    method: "post",
    path: "/claims/:id/advance",
    permission: "claim:upload",
    handler: ({ params }) => {
      const claim = findClaim(params.id as string);
      const next = NEXT_STAGE[claim.pipelineStage];
      if (!next) throw new HttpError(422, "This claim has already been checked");
      if (next === "ready") {
        const store = getStore();
        const content = runChecks(claim);
        store.billLines.push(...content.billLines);
        store.documents.push(...content.documents);
        store.flags.push(...content.flags);
        claim.riskScore = riskScore(content.flags, claim.claimedAmount);
        claim.status = "needs_review";
        audit(null, "claim_checked", "claim", claim.id, `Automated checks raised ${content.flags.length} flags on ${claim.id}`);
      } else {
        claim.status = "processing";
      }
      claim.pipelineStage = next;
      return summarise(claim);
    },
  },
  {
    method: "patch",
    path: "/claims/:id/flags/:flagId",
    permission: "claim:decide",
    handler: ({ params, body, user }) => {
      const claim = findClaim(params.id as string);
      if (!isOpenForDecisions(claim.status)) throw new HttpError(422, "This claim is no longer open for decisions");
      const flag = found(
        flagsOf(claim.id).find((f) => f.id === params.flagId),
        "Flag",
      );
      const { decision, note } = parseBody(flagDecisionBodySchema, body);
      flag.decision = decision;
      flag.reviewerNote = decision === "pending" ? null : note || null;
      flag.decidedBy = decision === "pending" ? null : user.name;
      flag.decidedAt = decision === "pending" ? null : new Date().toISOString();
      audit(user, "flag_decided", "flag", flag.id, `Set "${FLAG_TYPE_LABELS[flag.type]}" flag on ${claim.id} to ${DECISION_LABELS[decision]}`);
      return flag;
    },
  },
  {
    method: "post",
    path: "/claims/:id/submit",
    permission: "claim:decide",
    handler: ({ params, body, user }) => {
      const claim = findClaim(params.id as string);
      if (!isOpenForDecisions(claim.status)) throw new HttpError(422, "This claim cannot be submitted");
      const flags = flagsOf(claim.id);
      if (flags.some((f) => f.decision === "pending")) {
        throw new HttpError(422, "Decide every flag before submitting");
      }
      const { reviewSeconds } = parseBody(submitClaimBodySchema, body);
      claim.status = reviewOutcome(flags);
      claim.reviewedAt = new Date().toISOString();
      claim.reviewMinutes = Math.max(1, Math.round(reviewSeconds / 60));
      claim.assignedReviewerId = user.id;
      audit(user, "claim_submitted", "claim", claim.id, `Submitted ${claim.id} as ${STATUS_LABELS[claim.status]}`);
      return detail(claim);
    },
  },
];

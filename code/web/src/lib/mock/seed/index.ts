import type {
  Appeal,
  AuditEvent,
  BillLine,
  Claim,
  ClaimDocument,
  ClaimStatus,
  Condition,
  Flag,
  FlagType,
  Hospital,
  Rule,
  TariffItem,
  User,
} from "@/api/schema";
import { FLAG_TYPE_LABELS, STATUS_LABELS } from "@/lib/utils/labels";
import { addDays, formatINR, toISODate } from "@/lib/utils/format";
import { isSubmitted } from "@/lib/utils/claimTotals";
import { DIAGNOSES, generateClaimContent } from "../content";
import { riskScore } from "../risk";
import { createRng, type Rng } from "../rng";
import { HOSPITALS, RULES, TARIFFS, USERS } from "./reference";

export interface Store {
  users: User[];
  hospitals: Hospital[];
  claims: Claim[];
  billLines: BillLine[];
  documents: ClaimDocument[];
  flags: Flag[];
  rules: Rule[];
  tariffs: TariffItem[];
  appeals: Appeal[];
  audit: AuditEvent[];
}

const FIRST = ["Aster", "Bramble", "Cobalt", "Dahlia", "Ember", "Fennel", "Garnet", "Hazel", "Indigo", "Juniper"];
const LAST = ["Demoson", "Testwala", "Mockery", "Sampleton", "Fauxwell", "Dummett", "Placer"];

export const maskName = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word.slice(0, 2) + "*".repeat(Math.max(2, word.length - 2)))
    .join(" ");

const DISMISS_REASONS = [
  "Treating doctor's note supports this charge.",
  "Within the agreed package rate for this hospital.",
  "Second sample was clinically necessary.",
  "Nursing chart entry was missed; verified with the ward register.",
];

const FLAGS_PER_CLAIM = [3, 2, 4, 1, 3, 2, 4, 3, 2, 3];

const DISPUTES: Record<FlagType, [dispute: string, evidence: string]> = {
  price_above_ceiling: [
    "The rate charged follows our revised schedule, not the ceiling applied.",
    "Revised rate schedule letter attached by the hospital billing desk.",
  ],
  billed_vs_administered: [
    "All units were opened for this patient, including wastage.",
    "Pharmacy issue register extract showing units dispensed to the ward.",
  ],
  billed_vs_documented: [
    "The service was provided but omitted from the summary.",
    "Signed service slip from the attending therapist.",
  ],
  diagnosis_mismatch: [
    "The investigation was ordered to rule out a complication.",
    "Addendum note from the treating consultant.",
  ],
  duplicate: [
    "The test was performed twice on separate days.",
    "Two separately timed lab requisition slips.",
  ],
};

const DAY = 86_400_000;

export function createSeed(now: Date): Store {
  const rng = createRng(20_260_101);
  const store: Store = {
    users: USERS.map((u) => ({ ...u })),
    hospitals: HOSPITALS.map((h) => ({ ...h })),
    claims: [],
    billLines: [],
    documents: [],
    flags: [],
    rules: RULES.map((r) => ({ ...r })),
    tariffs: TARIFFS.map((t) => ({ ...t })),
    appeals: [],
    audit: [],
  };

  const reviewed: ClaimStatus[] = rng.shuffle<ClaimStatus>([
    ...Array<ClaimStatus>(3).fill("closed"),
    ...Array<ClaimStatus>(5).fill("appealed"),
    ...Array<ClaimStatus>(6).fill("approved"),
    ...Array<ClaimStatus>(12).fill("approved_with_deduction"),
    ...Array<ClaimStatus>(4).fill("query_raised"),
  ]);
  const statuses: ClaimStatus[] = [
    ...reviewed,
    ...Array<ClaimStatus>(26).fill("needs_review"),
    "processing",
    "processing",
    "uploaded",
    "uploaded",
  ];

  const reviewers = store.users.filter((u) => u.role === "reviewer" && u.active);
  let withContent = 0;
  let closedCount = 0;

  statuses.forEach((status, index) => {
    const condition = rng.pick<Condition>(["dengue", "gastroenteritis", "cataract"]);
    const hospital = store.hospitals[(index * 3 + Math.floor(index / 8)) % store.hospitals.length] as Hospital;
    const reviewer = reviewers[index % reviewers.length] as User;
    const stay = condition === "cataract" ? 1 : condition === "dengue" ? rng.int(3, 6) : rng.int(2, 4);
    const ageDays = index < 30 ? Math.round(112 - index * 3.4) : index < 56 ? Math.round(10 - (index - 30) * 0.4) : 0;
    const received = new Date(now.getTime() - ageDays * DAY - rng.int(20, 600) * 60_000);
    const admission = addDays(received, -(rng.int(3, 9) + stay));

    const claim: Claim = {
      id: `CLM-${2001 + index}`,
      patient: {
        maskedName: maskName(`${rng.pick(FIRST)} ${rng.pick(LAST)}`),
        age: condition === "cataract" ? rng.int(55, 82) : rng.int(8, 68),
        sex: rng.pick(["M", "F"] as const),
      },
      policyNumber: `DEMO-POL-${String(100_000 + rng.int(0, 899_999))}`,
      hospitalId: hospital.id,
      condition,
      diagnosis: DIAGNOSES[condition],
      admissionDate: toISODate(admission),
      dischargeDate: toISODate(addDays(admission, stay)),
      claimedAmount: rng.int(70, 150) * 1000,
      status,
      pipelineStage: status === "uploaded" ? "reading" : status === "processing" ? "standardising" : "ready",
      riskScore: 0,
      assignedReviewerId: reviewer.id,
      receivedAt: received.toISOString(),
      slaDueDate: toISODate(addDays(received, 5)),
      reviewedAt: null,
      reviewMinutes: null,
    };
    store.claims.push(claim);
    addEvent(store, received, reviewer, "claim_uploaded", "claim", claim.id, `Uploaded ${claim.id}`);
    if (status === "uploaded" || status === "processing") return;

    const content = generateClaimContent({
      claim,
      hospitalName: hospital.name,
      flagCount: FLAGS_PER_CLAIM[withContent++ % FLAGS_PER_CLAIM.length] as number,
      rules: store.rules,
      tariffs: store.tariffs,
      rng,
      professionalFee: rng.int(16, 90) * 500,
    });
    claim.claimedAmount = content.total;
    claim.riskScore = riskScore(content.flags, content.total);
    store.billLines.push(...content.billLines);
    store.documents.push(...content.documents);
    store.flags.push(...content.flags);
    addEvent(store, new Date(received.getTime() + 90_000), null, "claim_checked", "claim", claim.id, `Automated checks raised ${content.flags.length} flags on ${claim.id}`);
    if (!isSubmitted(status)) return;

    const slow = rng.next() < 0.15 ? 5 : 0;
    const reviewedAt = new Date(
      Math.min(now.getTime() - 60_000, received.getTime() + (rng.int(1, 4) + slow) * DAY),
    );
    claim.reviewedAt = reviewedAt.toISOString();
    claim.reviewMinutes = rng.int(7, 32);
    decideFlags(content.flags, status, reviewer, reviewedAt, rng);
    for (const flag of content.flags) {
      addEvent(store, reviewedAt, reviewer, "flag_decided", "flag", flag.id, `${decisionVerb(flag)} "${FLAG_TYPE_LABELS[flag.type]}" flag on ${claim.id} (${formatINR(flag.excessAmount)})`);
    }
    addEvent(store, new Date(reviewedAt.getTime() + 30_000), reviewer, "claim_submitted", "claim", claim.id, `Submitted ${claim.id} as ${STATUS_LABELS[status === "appealed" || status === "closed" ? "approved_with_deduction" : status]}`);

    if (status === "appealed" || status === "closed") {
      addAppeal(store, claim, content.flags, status === "closed" ? closedCount++ : null, now);
    }
  });

  store.audit.sort((a, b) => b.at.localeCompare(a.at));
  return store;
}

const decisionVerb = (flag: Flag) =>
  flag.decision === "upheld" ? "Upheld" : flag.decision === "dismissed" ? "Dismissed" : "Queried";

function decideFlags(flags: Flag[], status: ClaimStatus, reviewer: User, at: Date, rng: Rng) {
  flags.forEach((flag, i) => {
    if (status === "approved") flag.decision = "dismissed";
    else if (status === "query_raised" && i === 0) flag.decision = "query_raised";
    else flag.decision = i === 0 || rng.next() < 0.65 ? "upheld" : "dismissed";
    flag.reviewerNote =
      flag.decision === "dismissed"
        ? rng.pick(DISMISS_REASONS)
        : flag.decision === "query_raised"
          ? "Please share supporting records for this charge."
          : null;
    flag.decidedBy = reviewer.name;
    flag.decidedAt = at.toISOString();
  });
}

/** `closedIndex` is null while the appeal is still open. */
function addAppeal(store: Store, claim: Claim, flags: Flag[], closedIndex: number | null, now: Date) {
  const flag = flags.find((f) => f.decision === "upheld");
  if (!flag) return;
  const lead = store.users.find((u) => u.role === "audit_lead") as User;
  const [dispute, hospitalEvidence] = DISPUTES[flag.type];
  const reviewedAt = Date.parse(claim.reviewedAt ?? claim.receivedAt);
  const raisedAt = new Date(Math.min(now.getTime() - 30_000, reviewedAt + 3 * DAY));
  const resolvedAt = new Date(Math.min(now.getTime() - 10_000, raisedAt.getTime() + 4 * DAY));
  const outcome: Appeal["outcome"] = closedIndex === null ? "pending" : closedIndex === 1 ? "reversed" : "maintained";
  const appeal: Appeal = {
    id: `APL-${String(store.appeals.length + 1).padStart(3, "0")}`,
    claimId: claim.id,
    flagId: flag.id,
    hospitalId: claim.hospitalId,
    raisedAt: raisedAt.toISOString(),
    dispute,
    hospitalEvidence,
    outcome,
    response:
      outcome === "pending"
        ? null
        : outcome === "reversed"
          ? "Supporting record accepted. The deduction is reversed."
          : "The evidence does not change the finding. The deduction stands.",
    resolvedBy: outcome === "pending" ? null : lead.name,
    resolvedAt: outcome === "pending" ? null : resolvedAt.toISOString(),
  };
  flag.reversedOnAppeal = outcome === "reversed";
  store.appeals.push(appeal);
  if (outcome !== "pending") {
    addEvent(store, resolvedAt, lead, "appeal_resolved", "appeal", appeal.id, `Resolved appeal ${appeal.id} on ${claim.id}: ${outcome}`);
  }
}

export function addEvent(
  store: Store,
  at: Date,
  actor: User | null,
  action: AuditEvent["action"],
  entityType: AuditEvent["entityType"],
  entityId: string,
  summary: string,
) {
  store.audit.push({
    id: `evt-${store.audit.length + 1}`,
    at: at.toISOString(),
    actorId: actor?.id ?? "system",
    actorName: actor?.name ?? "System",
    actorRole: actor?.role ?? null,
    action,
    entityType,
    entityId,
    summary,
  });
}

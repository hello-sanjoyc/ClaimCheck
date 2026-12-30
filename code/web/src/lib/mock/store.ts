import type { Claim, ClaimSummary, User } from "@/api/schema";
import type { AuditEvent } from "@/api/schema";
import { computeClaimTotals } from "@/lib/utils/claimTotals";
import { addEvent, createSeed, type Store } from "./seed";

export type { Store };

let store: Store | null = null;

export const getStore = (): Store => (store ??= createSeed(new Date()));

export const resetStore = (now = new Date()): Store => (store = createSeed(now));

/** Records an action taken now, newest first. */
export function audit(
  actor: User | null,
  action: AuditEvent["action"],
  entityType: AuditEvent["entityType"],
  entityId: string,
  summary: string,
) {
  const s = getStore();
  addEvent(s, new Date(), actor, action, entityType, entityId, summary);
  s.audit.unshift(s.audit.pop() as AuditEvent);
}

export const linesOf = (claimId: string) => getStore().billLines.filter((l) => l.claimId === claimId);
export const flagsOf = (claimId: string) => getStore().flags.filter((f) => f.claimId === claimId);

export function summarise(claim: Claim): ClaimSummary {
  const s = getStore();
  const flags = flagsOf(claim.id);
  return {
    ...claim,
    hospitalName: s.hospitals.find((h) => h.id === claim.hospitalId)?.name ?? "Unknown hospital",
    reviewerName: s.users.find((u) => u.id === claim.assignedReviewerId)?.name ?? null,
    flagCount: flags.length,
    pendingFlagCount: flags.filter((f) => f.decision === "pending").length,
    totals: computeClaimTotals(claim.claimedAmount, linesOf(claim.id), flags),
  };
}

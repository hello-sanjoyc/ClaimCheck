import type { BillLine, ClaimStatus, ClaimTotals, Flag } from "@/api/schema";

type Line = Pick<BillLine, "id" | "amount">;
type TotalFlag = Pick<Flag, "billLineId" | "excessAmount" | "decision" | "reversedOnAppeal">;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Deductions are capped per bill line, so two flags on one line never remove more than the line.
 * Dismissed flags and flags reversed on appeal deduct nothing.
 */
export function computeClaimTotals(claimedAmount: number, lines: Line[], flags: TotalFlag[]): ClaimTotals {
  let flagged = 0;
  let upheld = 0;
  let onHold = 0;

  for (const line of lines) {
    const active = flags.filter((f) => f.billLineId === line.id && f.decision !== "dismissed" && !f.reversedOnAppeal);
    if (active.length === 0) continue;
    const excessFor = (decision: Flag["decision"]) =>
      sum(active.filter((f) => f.decision === decision).map((f) => f.excessAmount));

    const lineUpheld = Math.min(line.amount, excessFor("upheld"));
    const lineHeld = Math.min(line.amount - lineUpheld, excessFor("query_raised"));
    const linePending = Math.min(line.amount - lineUpheld - lineHeld, excessFor("pending"));

    upheld += lineUpheld;
    onHold += lineHeld;
    flagged += lineUpheld + lineHeld + linePending;
  }

  return { claimed: claimedAmount, flagged, upheld, onHold, proposedPayable: claimedAmount - upheld - onHold };
}

/** Everything the checks found, whatever was decided later. */
export function identifiedExcess(lines: Line[], flags: Pick<Flag, "billLineId" | "excessAmount">[]): number {
  return sum(
    lines.map((line) =>
      Math.min(line.amount, sum(flags.filter((f) => f.billLineId === line.id).map((f) => f.excessAmount))),
    ),
  );
}

export function reviewOutcome(
  flags: Pick<Flag, "decision">[],
): Extract<ClaimStatus, "approved" | "approved_with_deduction" | "query_raised"> {
  if (flags.some((f) => f.decision === "query_raised")) return "query_raised";
  if (flags.some((f) => f.decision === "upheld")) return "approved_with_deduction";
  return "approved";
}

export const isOpenForDecisions = (status: ClaimStatus) => status === "needs_review" || status === "query_raised";

export const isSubmitted = (status: ClaimStatus) =>
  status !== "uploaded" && status !== "processing" && status !== "needs_review";

export const needsManualCheck = (flag: Pick<Flag, "confidence">) => flag.confidence < 0.6;

export const riskBand = (score: number) => (score >= 70 ? "high" : score >= 40 ? "medium" : "low");

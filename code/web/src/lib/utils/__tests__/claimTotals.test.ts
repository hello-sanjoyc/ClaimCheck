import { describe, expect, it } from "vitest";
import type { Flag, FlagDecision } from "@/api/schema";
import { computeClaimTotals, identifiedExcess, reviewOutcome } from "../claimTotals";

const lines = [
  { id: "a", amount: 1000 },
  { id: "b", amount: 500 },
];

const flag = (billLineId: string, excessAmount: number, decision: FlagDecision, reversedOnAppeal = false) =>
  ({ billLineId, excessAmount, decision, reversedOnAppeal }) satisfies Partial<Flag>;

describe("computeClaimTotals", () => {
  it("pays the full claim when there are no flags", () => {
    expect(computeClaimTotals(1500, lines, [])).toEqual({
      claimed: 1500,
      flagged: 0,
      upheld: 0,
      onHold: 0,
      proposedPayable: 1500,
    });
  });

  it("does not deduct undecided flags, because a person decides every flag", () => {
    const totals = computeClaimTotals(1500, lines, [flag("a", 200, "pending")]);
    expect(totals).toMatchObject({ flagged: 200, upheld: 0, proposedPayable: 1500 });
  });

  it("deducts upheld amounts and holds queried amounts", () => {
    const totals = computeClaimTotals(1500, lines, [flag("a", 200, "upheld"), flag("b", 300, "query_raised")]);
    expect(totals).toMatchObject({ flagged: 500, upheld: 200, onHold: 300, proposedPayable: 1000 });
  });

  it("ignores dismissed flags and flags reversed on appeal", () => {
    const totals = computeClaimTotals(1500, lines, [flag("a", 200, "dismissed"), flag("b", 300, "upheld", true)]);
    expect(totals).toMatchObject({ flagged: 0, upheld: 0, proposedPayable: 1500 });
  });

  it("never deducts more than a bill line is worth", () => {
    const totals = computeClaimTotals(1500, lines, [flag("b", 400, "upheld"), flag("b", 400, "query_raised")]);
    expect(totals).toMatchObject({ upheld: 400, onHold: 100, flagged: 500, proposedPayable: 1000 });
  });

  it("caps identified excess per line too", () => {
    expect(identifiedExcess(lines, [flag("b", 400, "pending"), flag("b", 400, "pending")])).toBe(500);
  });
});

describe("reviewOutcome", () => {
  it("prefers a query over a deduction over approval", () => {
    expect(reviewOutcome([])).toBe("approved");
    expect(reviewOutcome([{ decision: "dismissed" }])).toBe("approved");
    expect(reviewOutcome([{ decision: "upheld" }, { decision: "dismissed" }])).toBe("approved_with_deduction");
    expect(reviewOutcome([{ decision: "upheld" }, { decision: "query_raised" }])).toBe("query_raised");
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { freshStore, signInAs } from "@/test/helpers";
import { api } from "../endpoints";
import type { ClaimForm } from "../schema";

const details: ClaimForm = {
  patientName: "Quartz Demoson",
  age: 34,
  sex: "F",
  policyNumber: "DEMO-POL-424242",
  hospitalId: "hsp-2",
  condition: "dengue",
  admissionDate: "2026-03-10",
  dischargeDate: "2026-03-14",
  claimedAmount: 90_000,
};

async function uploadAndCheck() {
  let claim = await api.createClaim({ details, fileNames: ["bill.pdf"] });
  expect(claim.status).toBe("uploaded");
  while (claim.pipelineStage !== "ready") claim = await api.advanceClaim(claim.id);
  return api.claim(claim.id);
}

beforeEach(async () => {
  freshStore();
  await signInAs("reviewer");
});

describe("claim workflow", () => {
  it("uploads, checks, decides, submits and moves the dashboard totals", async () => {
    const before = await api.dashboard();
    const detail = await uploadAndCheck();

    expect(detail.claim.status).toBe("needs_review");
    expect(detail.claim.patient.maskedName).toBe("Qu**** De*****");
    expect(detail.billLines.reduce((sum, l) => sum + l.amount, 0)).toBe(90_000);
    expect(detail.flags.length).toBeGreaterThan(0);

    const uploaded = await api.dashboard();
    expect(uploaded.kpis.awaitingReview).toBe(before.kpis.awaitingReview + 1);
    expect(uploaded.kpis.claimedValue).toBe(before.kpis.claimedValue + 90_000);
    expect(uploaded.kpis.excessIdentified).toBeGreaterThan(before.kpis.excessIdentified);

    await expect(api.submitClaim(detail.claim.id, 120)).rejects.toMatchObject({ status: 422 });
    for (const flag of detail.flags) await api.decideFlag(detail.claim.id, flag.id, { decision: "upheld" });
    const submitted = await api.submitClaim(detail.claim.id, 120);

    expect(submitted.claim.status).toBe("approved_with_deduction");
    const { totals } = submitted.claim;
    expect(totals.proposedPayable).toBe(totals.claimed - totals.upheld);

    const after = await api.dashboard();
    expect(after.kpis.excessUpheld).toBe(before.kpis.excessUpheld + totals.upheld);
    expect(after.kpis.awaitingReview).toBe(before.kpis.awaitingReview);

    await expect(
      api.decideFlag(detail.claim.id, detail.flags[0]!.id, { decision: "dismissed", note: "too late now" }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("rejects a claimed amount below the itemised bill", async () => {
    await expect(
      api.createClaim({
        details: { ...details, condition: "cataract", claimedAmount: 1000 },
        fileNames: ["bill.pdf"],
      }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("removes a reversed deduction from verified savings", async () => {
    await signInAs("audit_lead");
    const appeal = (await api.appeals()).find((a) => a.outcome === "pending")!;
    const before = await api.dashboard();

    await api.resolveAppeal(appeal.id, { outcome: "reversed", response: "Evidence accepted on review." });

    const after = await api.dashboard();
    expect(after.kpis.excessUpheld).toBe(before.kpis.excessUpheld - appeal.flag.excessAmount);
    expect((await api.claim(appeal.claimId)).claim.status).toBe("closed");
  });

  it("does not raise flags for a disabled rule", async () => {
    await signInAs("admin");
    for (const rule of await api.rules()) await api.updateRule(rule.id, { enabled: false });
    await signInAs("reviewer");
    expect((await uploadAndCheck()).flags).toHaveLength(0);
  });

  it("filters, sorts and paginates the queue", async () => {
    const page = await api.claims({ condition: "cataract", sort: "claimedAmount", order: "asc", pageSize: 5 });
    const amounts = page.items.map((c) => c.claimedAmount);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
    expect(page.items.every((c) => c.condition === "cataract")).toBe(true);
    expect((await api.claims({ search: "clm-2001" })).total).toBe(1);
    expect((await api.claims({ page: 99 })).page).toBe(6);
  });
});

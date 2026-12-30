import { describe, expect, it } from "vitest";
import {
  appealSchema,
  auditEventSchema,
  billLineSchema,
  claimDocumentSchema,
  claimSchema,
  flagSchema,
  hospitalSchema,
  ruleSchema,
  tariffItemSchema,
  userSchema,
} from "@/lib/schemas";
import { createSeed } from "../seed";

const NOW = new Date("2026-03-18T10:00:00Z");
const seed = createSeed(NOW);

describe("seed data", () => {
  it("is deterministic", () => {
    expect(createSeed(NOW)).toEqual(seed);
  });

  it("has the agreed volumes", () => {
    expect(seed.claims).toHaveLength(60);
    expect(seed.hospitals).toHaveLength(8);
    expect(new Set(seed.claims.map((c) => c.condition)).size).toBe(3);
    expect(seed.flags.length).toBeGreaterThanOrEqual(140);
    expect(seed.flags.length).toBeLessThanOrEqual(160);
    expect(new Set(seed.flags.map((f) => f.type)).size).toBe(5);
    expect(seed.flags.some((f) => f.confidence < 0.6)).toBe(true);
  });

  it("matches every schema", () => {
    const checks = [
      [claimSchema, seed.claims],
      [billLineSchema, seed.billLines],
      [claimDocumentSchema, seed.documents],
      [flagSchema, seed.flags],
      [hospitalSchema, seed.hospitals],
      [ruleSchema, seed.rules],
      [tariffItemSchema, seed.tariffs],
      [appealSchema, seed.appeals],
      [userSchema, seed.users],
      [auditEventSchema, seed.audit],
    ] as const;
    for (const [schema, rows] of checks) {
      for (const row of rows) expect(schema.safeParse(row).error).toBeUndefined();
    }
  });

  it("shows evidence for every flag on the cited page", () => {
    for (const flag of seed.flags) {
      const page = seed.documents.find((d) => d.id === flag.documentId)?.pages.find((p) => p.number === flag.page);
      expect(page?.text, flag.id).toContain(flag.evidenceText);
    }
  });

  it("keeps bill totals and excess amounts consistent", () => {
    for (const claim of seed.claims) {
      const lines = seed.billLines.filter((l) => l.claimId === claim.id);
      if (lines.length) expect(lines.reduce((s, l) => s + l.amount, 0), claim.id).toBe(claim.claimedAmount);
    }
    for (const flag of seed.flags) {
      const line = seed.billLines.find((l) => l.id === flag.billLineId);
      expect(flag.excessAmount, flag.id).toBeLessThanOrEqual(line?.amount ?? 0);
    }
  });

  it("never leaves a flag undecided on a submitted claim", () => {
    const open = new Set(seed.claims.filter((c) => c.status === "needs_review").map((c) => c.id));
    for (const flag of seed.flags) expect(flag.decision === "pending").toBe(open.has(flag.claimId));
  });

  it("uses no timestamps in the future", () => {
    for (const event of seed.audit) expect(Date.parse(event.at)).toBeLessThanOrEqual(NOW.getTime());
  });
});

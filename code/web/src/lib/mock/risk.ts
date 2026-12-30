import type { Flag, Severity } from "@/api/schema";

const WEIGHT: Record<Severity, number> = { low: 8, medium: 14, high: 22, critical: 30 };

export function riskScore(flags: Flag[], claimedAmount: number): number {
  const weighted = flags.reduce((sum, f) => sum + WEIGHT[f.severity] * f.confidence, 0);
  const excess = flags.reduce((sum, f) => sum + f.excessAmount, 0);
  return Math.min(98, Math.round(8 + weighted + (excess / Math.max(1, claimedAmount)) * 120));
}

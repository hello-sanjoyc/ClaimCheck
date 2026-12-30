import type { ClaimListParams } from "@/api/schema";

export const claimKeys = {
  all: ["claims"] as const,
  list: (params: Partial<ClaimListParams>) => [...claimKeys.all, "list", params] as const,
  detail: (claimId: string) => [...claimKeys.all, "detail", claimId] as const,
};

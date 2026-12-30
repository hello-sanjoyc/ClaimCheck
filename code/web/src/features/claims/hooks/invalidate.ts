import type { QueryClient } from "@tanstack/react-query";
import { appealKeys } from "@/features/appeals/queryKeys";
import { auditKeys } from "@/features/audit/queryKeys";
import { dashboardKeys } from "@/features/dashboard/queryKeys";
import { hospitalKeys } from "@/features/hospitals/queryKeys";
import { reportKeys } from "@/features/reports/queryKeys";
import { claimKeys } from "../queryKeys";

/** Every view that is computed from claims and their flags. */
export function invalidateClaimViews(queryClient: QueryClient) {
  const keys = [claimKeys.all, dashboardKeys.all, hospitalKeys.all, reportKeys.all, appealKeys.all, auditKeys.all];
  return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}

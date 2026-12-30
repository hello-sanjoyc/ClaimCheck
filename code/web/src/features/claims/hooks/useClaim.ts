import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/app/AuthContext";
import { api } from "@/api/endpoints";
import type { ClaimDetail, Flag, FlagDecisionBody } from "@/api/schema";
import { useToast } from "@/components/ui/Toast";
import { computeClaimTotals } from "@/lib/utils/claimTotals";
import { claimKeys } from "../queryKeys";
import { invalidateClaimViews } from "./invalidate";

export const useClaim = (claimId: string) =>
  useQuery({ queryKey: claimKeys.detail(claimId), queryFn: () => api.claim(claimId) });

function withFlag(detail: ClaimDetail, flag: Flag): ClaimDetail {
  const flags = detail.flags.map((f) => (f.id === flag.id ? flag : f));
  return {
    ...detail,
    flags,
    claim: {
      ...detail.claim,
      pendingFlagCount: flags.filter((f) => f.decision === "pending").length,
      totals: computeClaimTotals(detail.claim.claimedAmount, detail.billLines, flags),
    },
  };
}

type DecisionInput = FlagDecisionBody & { flagId: string };

/** Optimistic: the screen changes at once and rolls back if the write fails. */
export function useFlagDecision(claimId: string) {
  const queryClient = useQueryClient();
  const user = useUser();
  const toast = useToast();
  const queryKey = claimKeys.detail(claimId);
  const mutationKey = ["flag-decision", claimId];

  const mutation = useMutation({
    mutationKey,
    // One at a time, so quick successive decisions reach the server in order.
    scope: { id: `flag-decision-${claimId}` },
    mutationFn: ({ flagId, ...body }: DecisionInput) => api.decideFlag(claimId, flagId, body),
    onMutate: async ({ flagId, decision, note }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ClaimDetail>(queryKey)?.flags.find((f) => f.id === flagId);
      queryClient.setQueryData<ClaimDetail>(queryKey, (detail) => {
        const flag = detail?.flags.find((f) => f.id === flagId);
        if (!detail || !flag) return detail;
        const pending = decision === "pending";
        return withFlag(detail, {
          ...flag,
          decision,
          reviewerNote: pending ? null : (note ?? null),
          decidedBy: pending ? null : user.name,
          decidedAt: pending ? null : new Date().toISOString(),
        });
      });
      return { previous };
    },
    onError: (error, _input, context) => {
      const previous = context?.previous;
      if (previous) {
        queryClient.setQueryData<ClaimDetail>(queryKey, (detail) => detail && withFlag(detail, previous));
      }
      toast(`Decision not saved: ${error.message}`, "error");
    },
    onSettled: () => {
      // Refetching while another decision is queued would undo its optimistic state.
      if (queryClient.isMutating({ mutationKey }) === 1) return invalidateClaimViews(queryClient);
    },
  });

  return { decide: mutation.mutate, saving: useIsMutating({ mutationKey }) > 0 };
}

export function useSubmitClaim(claimId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (reviewSeconds: number) => api.submitClaim(claimId, reviewSeconds),
    onSuccess: async (detail) => {
      queryClient.setQueryData(claimKeys.detail(claimId), detail);
      toast(`${claimId} submitted`);
      await invalidateClaimViews(queryClient);
    },
    onError: (error) => toast(error.message, "error"),
  });
}

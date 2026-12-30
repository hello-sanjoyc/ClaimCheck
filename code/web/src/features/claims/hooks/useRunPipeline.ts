import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/endpoints";
import type { ClaimSummary } from "@/api/schema";
import { useToast } from "@/components/ui/Toast";
import { invalidateClaimViews } from "./invalidate";

/** Steps a claim through Reading, Standardising, Checking and Ready. */
export function useRunPipeline(onStage?: (claim: ClaimSummary) => void) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (start: ClaimSummary) => {
      let claim = start;
      while (claim.pipelineStage !== "ready") {
        claim = await api.advanceClaim(claim.id);
        onStage?.(claim);
      }
      return claim;
    },
    onError: (error) => toast(`Checks stopped: ${error.message}`, "error"),
    onSettled: () => invalidateClaimViews(queryClient),
  });
}

import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/Skeleton";
import { ClaimsQueueScreen } from "@/features/claims/components/ClaimsQueueScreen";

export default function ClaimsPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={10} label="Loading claims" />}>
      <ClaimsQueueScreen />
    </Suspense>
  );
}

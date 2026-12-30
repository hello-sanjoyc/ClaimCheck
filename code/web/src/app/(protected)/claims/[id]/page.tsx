import { ClaimReviewScreen } from "@/features/claims/components/review/ClaimReviewScreen";

export default async function ClaimReviewPage({ params }: PageProps<"/claims/[id]">) {
  const { id } = await params;
  return <ClaimReviewScreen claimId={decodeURIComponent(id)} />;
}

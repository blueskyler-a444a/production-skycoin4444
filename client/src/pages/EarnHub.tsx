import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function EarnHub() {
  return (
    <HonestPreviewPage
      feature="Earn hub"
      title="Earn preview"
      description="Staking yields, APY calculators, and engagement payouts are not available."
      details="This page does not publish TVL, APY, staker counts, token prices, or reward history. Financial features stay disabled until they are independently reviewed."
      primaryHref="/staking"
      primaryLabel="Open staking preview"
      secondaryHref="/mining"
      secondaryLabel="Mining preview"
    />
  );
}

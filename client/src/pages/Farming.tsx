import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Farming() {
  return (
    <HonestPreviewPage
      feature="Yield farming"
      title="Yield products are disabled"
      description="Liquidity pools, APY figures, and farm deposits are not available."
      details="This page does not show fabricated TVL, multipliers, or reward charts. No deposits, harvests, or token payouts are processed while financial features stay off."
      primaryHref="/wallet"
      primaryLabel="Open wallet preview"
      secondaryHref="/staking"
      secondaryLabel="Staking preview"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function YieldFarming() {
  return (
    <HonestPreviewPage
      feature="Yield farming"
      title="Yield products are disabled"
      description="Pool APY, TVL, and farm actions are unpublished."
      details="This page does not invent liquidity, prices, or daily rewards. Financial features remain disabled until an independent review is complete."
      primaryHref="/farming"
      primaryLabel="Open farming preview"
    />
  );
}

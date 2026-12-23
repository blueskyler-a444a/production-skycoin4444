import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CrossChainInterop() {
  return (
    <HonestPreviewPage
      feature="Cross-chain"
      title="Cross-chain bridges are disabled"
      description="This page does not invent TVL, bridge transfers, or completed swap values."
      details="No chain bridge, liquidity pool, or settlement path is connected in this build."
      primaryHref="/crypto"
      primaryLabel="Crypto preview"
    />
  );
}

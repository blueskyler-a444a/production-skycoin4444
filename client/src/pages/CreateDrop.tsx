import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreateDrop() {
  return (
    <HonestPreviewPage
      feature="Creator drops"
      title="Exclusive drops are disabled"
      description="This page does not invent SKY444 prices, supply sales, platform fees, or a launched drop."
      details="Minting, checkout, and token-gated access stay disabled while financial features are off."
      primaryHref="/creator"
      primaryLabel="Creator hub"
      secondaryHref="/marketplace"
      secondaryLabel="Marketplace preview"
    />
  );
}

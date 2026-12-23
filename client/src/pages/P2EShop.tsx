import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function P2EShop() {
  return (
    <HonestPreviewPage
      feature="In-game shop"
      title="The in-game shop is disabled"
      description="This page does not keep a play balance or complete client-only purchases."
      details="Arcade play remains a preview. Wagering and token checkout stay off."
      primaryHref="/arcade"
      primaryLabel="Open arcade"
      secondaryHref="/marketplace"
      secondaryLabel="Marketplace preview"
    />
  );
}

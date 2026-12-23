import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DigitalArtStore() {
  return (
    <HonestPreviewPage
      feature="Digital art store"
      title="Art checkout is disabled"
      description="This store does not publish a generated catalog, random prices, or a mock checkout."
      details="No print is sold or minted from this preview. Marketplace browsing remains available without purchases."
      primaryHref="/marketplace"
      primaryLabel="Marketplace preview"
      secondaryHref="/payments"
      secondaryLabel="Payment status"
    />
  );
}

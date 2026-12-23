import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DeveloperMarketplace() {
  return (
    <HonestPreviewPage
      feature="Developer marketplace"
      title="Developer asset listings are unpublished"
      description="This page does not invent prices, star ratings, download counts, or bestseller badges."
      details="No stored developer-asset catalog is published in this build."
      primaryHref="/marketplace"
      primaryLabel="Marketplace"
    />
  );
}

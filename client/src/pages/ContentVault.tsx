import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ContentVault() {
  return (
    <HonestPreviewPage
      feature="Content vault"
      title="Premium vault items are unpublished"
      description="This page does not invent locked media, view counts, or unlock tiers."
      details="No vault catalog is stored for public browsing. Open Explore for public posts."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/creator"
      secondaryLabel="Creator records"
    />
  );
}

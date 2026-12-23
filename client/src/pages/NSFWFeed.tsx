import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function NSFWFeed() {
  return (
    <HonestPreviewPage
      feature="Age-gated feed"
      title="Age-gated feeds are unpublished"
      description="This page does not invent adult listings, prices, likes, or compliance claims."
      details="No age-gated catalog is published. Open Explore for public posts."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreatorSpotlight() {
  return (
    <HonestPreviewPage
      feature="Creator spotlight"
      title="Creator spotlight is unpublished"
      description="Subscriber counts, live viewer totals, and creator earnings are not published."
      details="This page does not invent featured creators, LIVE badges, or payout figures. Open Social or Explore to browse real posts and profiles."
      primaryHref="/social"
      primaryLabel="Open Social"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
}

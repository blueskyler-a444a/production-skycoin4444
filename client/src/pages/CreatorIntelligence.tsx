import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreatorIntelligence() {
  return (
    <HonestPreviewPage
      feature="Creator intelligence"
      title="Creator forecasts are unpublished"
      description="This page does not invent revenue ranges, growth scores, or payout predictions."
      details="Creator analytics remain unpublished. Open stored creator records if you have them."
      primaryHref="/creator"
      primaryLabel="Creator records"
      secondaryHref="/creator-analytics"
      secondaryLabel="Creator analytics"
    />
  );
}

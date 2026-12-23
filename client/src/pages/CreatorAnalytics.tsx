import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreatorAnalytics() {
  return (
    <HonestPreviewPage
      feature="Creator analytics"
      title="Creator analytics are unpublished"
      description="This page does not invent follower, view, like, or revenue charts."
      details="Open the creator dashboard for stored account records, or Social to browse published posts. Paid performance metrics stay disabled while financial features are off."
      primaryHref="/creator"
      primaryLabel="Open creator dashboard"
      secondaryHref="/social"
      secondaryLabel="Open Social"
    />
  );
}

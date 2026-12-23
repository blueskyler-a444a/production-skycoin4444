import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function NarrativeEngine() {
  return (
    <HonestPreviewPage
      feature="Narrative engine"
      title="Investor narratives are unpublished"
      description="This page does not invent market size, revenue projections, valuation, or engagement scores."
      details="No fundraising narrative or investment offer is published in this build."
      primaryHref="/investor-portal"
      primaryLabel="Project status"
    />
  );
}

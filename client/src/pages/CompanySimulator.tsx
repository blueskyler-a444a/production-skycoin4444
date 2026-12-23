import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CompanySimulator() {
  return (
    <HonestPreviewPage
      feature="Company simulator"
      title="Company forecasts are unpublished"
      description="This page does not invent revenue, valuation, or user-growth scenarios."
      details="No operating forecast is published. Open the knowledge base for honest product status."
      primaryHref="/knowledge-base"
      primaryLabel="Knowledge base"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

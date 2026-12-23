import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Phase2to4Dashboard() {
  return (
    <HonestPreviewPage
      feature="Phase 2-4 intelligence"
      title="Intelligence figures are unpublished"
      description="This dashboard does not invent market size, monthly prices, competitive share, or simulated company metrics."
      details="Competitive radar, experiments, and product-brain routes stay on their own unpublished pages."
      primaryHref="/competitive-radar"
      primaryLabel="Competitive radar"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

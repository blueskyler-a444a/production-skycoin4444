import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AdaptiveRoadmap() {
  return (
    <HonestPreviewPage
      feature="Adaptive roadmap"
      title="Roadmap telemetry is unpublished"
      description="This page does not invent demand scores, completion percentages, or market-timing signals."
      details="No adaptive roadmap is published. Open the knowledge base for honest product status."
      primaryHref="/knowledge-base"
      primaryLabel="Knowledge base"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

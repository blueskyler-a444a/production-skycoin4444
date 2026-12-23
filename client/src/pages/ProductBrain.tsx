import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ProductBrain() {
  return (
    <HonestPreviewPage
      feature="Product brain"
      title="Playbook effectiveness is unpublished"
      description="This page does not invent playbook versions, usage counts, conversion rates, or lesson scores."
      details="No product-knowledge telemetry is connected. Open the knowledge base for honest product status."
      primaryHref="/knowledge-base"
      primaryLabel="Knowledge base"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

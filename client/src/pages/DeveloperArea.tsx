import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DeveloperArea() {
  return (
    <HonestPreviewPage
      feature="Developer area"
      title="Developer metrics are unpublished"
      description="This dashboard does not invent router counts, latency, success rates, or agent execution logs."
      details="Use API docs for the current endpoint notes, and System status for live health probes."
      primaryHref="/api-docs"
      primaryLabel="API notes"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

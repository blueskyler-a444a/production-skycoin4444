import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SystemObservability() {
  return (
    <HonestPreviewPage
      feature="System observability"
      title="Observability events are unpublished"
      description="This page does not invent payment events, connection latency, or live message rates."
      details="Open system status for real health probes. Simulated event streams are disabled."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/server-health"
      secondaryLabel="Server health"
    />
  );
}

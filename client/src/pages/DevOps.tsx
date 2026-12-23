import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DevOps() {
  return (
    <HonestPreviewPage
      feature="DevOps hub"
      title="DevOps telemetry is unpublished"
      description="This page does not invent container status, PromQL values, or acquisition valuations."
      details="Open system status and server health for real probes. No DevOps control plane is published."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/server-health"
      secondaryLabel="Server health"
    />
  );
}

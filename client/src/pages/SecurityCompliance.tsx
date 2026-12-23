import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SecurityCompliance() {
  return (
    <HonestPreviewPage
      feature="Security compliance"
      title="Compliance telemetry is unpublished"
      description="This page does not invent live security layers, audit events, payment executions, or trust scores."
      details="Account security tools remain on the Security page. Independent review is still open."
      primaryHref="/security"
      primaryLabel="Open security"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

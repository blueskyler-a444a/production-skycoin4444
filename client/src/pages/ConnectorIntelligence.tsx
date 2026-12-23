import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ConnectorIntelligence() {
  return (
    <HonestPreviewPage
      feature="Connector intelligence"
      title="Connector health is unpublished"
      description="This page does not invent connected platforms, sync times, or health scores."
      details="No third-party connector telemetry is published in this build."
      primaryHref="/system-status"
      primaryLabel="System status"
    />
  );
}

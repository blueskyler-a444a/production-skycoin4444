import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AnomalyDetection() {
  return (
    <HonestPreviewPage
      feature="Anomaly detection"
      title="Anomaly detection is unpublished"
      description="No live sensor feed, isolation-forest scores, or processed-event counters are available."
      details="This page does not simulate temperature, humidity, vibration, or live ML telemetry. System health is reported on the status page."
      primaryHref="/system-status"
      primaryLabel="Open system status"
    />
  );
}

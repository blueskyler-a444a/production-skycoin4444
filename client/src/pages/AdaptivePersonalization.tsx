import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AdaptivePersonalization() {
  return (
    <HonestPreviewPage
      feature="Adaptive personalization"
      title="Personalization models are unpublished"
      description="This page does not invent signal weights, model accuracy, or training timestamps."
      details="Feed ranking telemetry is unpublished. Open the social feed for stored posts."
      primaryHref="/social"
      primaryLabel="Open social feed"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

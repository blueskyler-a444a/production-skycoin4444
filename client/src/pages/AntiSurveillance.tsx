import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AntiSurveillance() {
  return (
    <HonestPreviewPage
      feature="Anti-surveillance"
      title="Tracker scans are unpublished"
      description="This page does not invent blocked-tracker counts or scan results."
      details="No browser scan or blocker telemetry is connected. Privacy settings remain on the account privacy pages."
      primaryHref="/privacy"
      primaryLabel="Privacy"
    />
  );
}

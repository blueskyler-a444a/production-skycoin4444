import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MemorySystem() {
  return (
    <HonestPreviewPage
      feature="Memory system"
      title="Memory telemetry is unpublished"
      description="This page does not invent memory counts, confidence scores, or sample user memories."
      details="No personal memory store is published on this route. Open HOPE AI for stored assistant history after sign-in."
      primaryHref="/hope-ai"
      primaryLabel="Open HOPE AI"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}

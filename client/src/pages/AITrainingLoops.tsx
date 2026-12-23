import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AITrainingLoops() {
  return (
    <HonestPreviewPage
      feature="AI training loops"
      title="Training telemetry is unpublished"
      description="This page does not invent model accuracy, sample counts, or last-train times."
      details="No training dashboard is published. Open AI Brain for signed-in chat and code tools."
      primaryHref="/ai-brain"
      primaryLabel="Open AI Brain"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

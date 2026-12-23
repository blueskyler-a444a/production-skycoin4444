import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function HOPEAIControl() {
  return (
    <HonestPreviewPage
      feature="HOPE AI control"
      title="HOPE AI agent controls are unpublished"
      description="This page does not invent agent load, task counts, or ethics toggles."
      details="Open HOPE AI for the stored assistant. Operator controls are unpublished."
      primaryHref="/hope-ai"
      primaryLabel="Open HOPE AI"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

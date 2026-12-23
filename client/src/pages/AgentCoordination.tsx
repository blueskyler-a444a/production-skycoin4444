import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentCoordination() {
  return (
    <HonestPreviewPage
      feature="Agent coordination"
      title="Agent coordination is unpublished"
      description="This page does not invent agent load, task counts, or success rates."
      details="No live agent fleet is published. Open HOPE AI for the stored assistant."
      primaryHref="/hope-ai"
      primaryLabel="Open HOPE AI"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

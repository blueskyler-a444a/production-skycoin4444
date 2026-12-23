import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentDebate() {
  return (
    <HonestPreviewPage
      feature="Agent debate"
      title="Agent debate is unpublished"
      description="This page does not invent revenue claims, ROI figures, or live agent arguments."
      details="No debate telemetry is published. Open HOPE AI for the stored assistant."
      primaryHref="/hope-ai"
      primaryLabel="Open HOPE AI"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

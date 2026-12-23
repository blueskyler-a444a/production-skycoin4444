import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentSprint() {
  return (
    <HonestPreviewPage
      feature="Agent sprint"
      title="Agent sprint runs are unpublished"
      description="This page does not invent completed tasks, price signals, or social posts."
      details="Multi-agent sprint execution is not presented as live work in this build."
      primaryHref="/agents/marketplace"
      primaryLabel="Agent catalog"
    />
  );
}

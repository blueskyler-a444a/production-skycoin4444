import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentCity() {
  return (
    <HonestPreviewPage
      feature="Agent city"
      title="Agent city activity is unpublished"
      description="This page does not invent working agents, completed tasks, or daily earnings."
      details="No stored agent-city simulation is connected in this build."
      primaryHref="/agents/marketplace"
      primaryLabel="Agent catalog"
    />
  );
}

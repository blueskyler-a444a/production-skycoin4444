import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentsDashboard() {
  return (
    <HonestPreviewPage
      feature="Agent dashboard"
      title="Autonomous agent activity is unpublished"
      description="This page does not invent a live agent fleet, task counts, or uptime figures."
      details="Agent chat previews may exist elsewhere. This dashboard does not claim that 44 agents are running or completing work."
      primaryHref="/agents/marketplace"
      primaryLabel="Agent catalog"
    />
  );
}

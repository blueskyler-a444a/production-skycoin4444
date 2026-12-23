import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentDetail() {
  return (
    <HonestPreviewPage
      feature="Agent detail"
      title="Agent runtime details are unpublished"
      description="This page does not invent task counts, uptime percentages, or live trading signals."
      details="No stored agent telemetry is connected. Open the agent catalog for the current preview list."
      primaryHref="/agents/marketplace"
      primaryLabel="Agent catalog"
    />
  );
}

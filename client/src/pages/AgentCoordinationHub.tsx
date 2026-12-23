import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentCoordinationHub() {
  return (
    <HonestPreviewPage
      feature="Agent coordination hub"
      title="Agent teams are unpublished"
      description="This page does not invent team workloads, sprint theater, or live agent status."
      details="Stored sprint history is not presented as a live agent fleet. Open system status for real probes."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/hope-ai"
      secondaryLabel="Open HOPE AI"
    />
  );
}

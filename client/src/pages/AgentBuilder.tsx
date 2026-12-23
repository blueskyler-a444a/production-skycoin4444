import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgentBuilder() {
  return (
    <HonestPreviewPage
      feature="Agent builder"
      title="Agent deploy is disabled"
      description="This page does not invent a saved agent, test run, or deployment."
      details="Custom agent creation and deploy stay disabled until a reviewed runtime and storage path exist."
      primaryHref="/agents/marketplace"
      primaryLabel="Agent catalog"
    />
  );
}

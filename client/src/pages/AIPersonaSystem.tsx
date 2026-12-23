import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AIPersonaSystem() {
  return (
    <HonestPreviewPage
      feature="AI personas"
      title="Synthetic personas are unpublished"
      description="This page does not invent persona activity, seed profiles, or live agent behavior."
      details="Synthetic persona posting stays disabled. Open HOPE AI for the stored assistant."
      primaryHref="/hope-ai"
      primaryLabel="Open HOPE AI"
      secondaryHref="/ai-persona-feed"
      secondaryLabel="Persona feed status"
    />
  );
}

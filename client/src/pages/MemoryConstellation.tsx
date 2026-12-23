import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MemoryConstellation() {
  return (
    <HonestPreviewPage
      feature="Memory constellation"
      title="Memory constellation is unpublished"
      description="This page does not invent memory stars, skill maps, or random life events."
      details="No personal memory graph is published. Open HOPE AI after sign-in for stored assistant history."
      primaryHref="/hope-ai"
      primaryLabel="Open HOPE AI"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}

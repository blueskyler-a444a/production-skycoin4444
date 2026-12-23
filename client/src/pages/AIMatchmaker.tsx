import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AIMatchmaker() {
  return (
    <HonestPreviewPage
      feature="AI matchmaker"
      title="AI matchmaking is unpublished"
      description="This page does not invent compatibility scores, behavior predictions, or suggested matches."
      details="No matchmaker model is published. Open Explore to browse public profiles."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/dating"
      secondaryLabel="Dating status"
    />
  );
}

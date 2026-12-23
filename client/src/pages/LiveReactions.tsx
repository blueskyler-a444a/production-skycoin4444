import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function LiveReactions() {
  return (
    <HonestPreviewPage
      feature="Live reactions"
      title="Live reaction counts are unpublished"
      description="This page does not simulate viewer counts, reaction totals, or incoming reactions from other users."
      details="Open Streaming to see stored stream records when they exist. Reaction overlays stay unpublished until a real stream session is available."
      primaryHref="/streaming"
      primaryLabel="Open streaming"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
}

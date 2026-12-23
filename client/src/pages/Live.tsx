import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Live() {
  return (
    <HonestPreviewPage
      feature="Live streams"
      title="No live streams are published"
      description="This page does not invent viewer counts, LIVE badges, or a mock stream catalog."
      details="Open Streaming to see real stream records when they exist, or Explore to browse public posts and profiles."
      primaryHref="/streaming"
      primaryLabel="Open streaming"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
}

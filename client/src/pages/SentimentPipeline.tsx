import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SentimentPipeline() {
  return (
    <HonestPreviewPage
      feature="Sentiment engine"
      title="Sentiment scanning is unpublished"
      description="This page does not invent Reddit, Twitter, Discord, or Telegram sentiment scores."
      details="No live social listening feed is published. Open Explore for stored public posts."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

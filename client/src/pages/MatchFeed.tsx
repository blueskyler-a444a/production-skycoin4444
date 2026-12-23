import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MatchFeed() {
  return (
    <HonestPreviewPage
      feature="Dating matches"
      title="No dating matches are published"
      description="This page does not invent match lists, unread counts, or engagement scores."
      details="Dating conversations are unpublished. Open Messages for stored direct messages, or Explore to browse public profiles."
      primaryHref="/messages"
      primaryLabel="Open Messages"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MatchChat() {
  return (
    <HonestPreviewPage
      feature="Dating chat"
      title="Dating chat is unpublished"
      description="This page does not invent match messages or automated replies."
      details="Use Messages for stored conversations. Dating chat is not a live product."
      primaryHref="/messages"
      primaryLabel="Open Messages"
      secondaryHref="/dating"
      secondaryLabel="Dating status"
    />
  );
}

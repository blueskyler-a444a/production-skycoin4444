import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export function VideoChat() {
  return (
    <HonestPreviewPage
      feature="Video chat"
      title="Video chat is unpublished"
      description="This page does not invent partners, live video streams, call timers, or translation overlays."
      details="No WebRTC session service is connected. Open Messages for stored conversations, or language partners for stored profiles."
      primaryHref="/messages"
      primaryLabel="Open Messages"
      secondaryHref="/language-partners"
      secondaryLabel="Language partners"
    />
  );
}

export default VideoChat;

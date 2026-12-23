import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function VideoArea() {
  return (
    <HonestPreviewPage
      feature="Video catalog"
      title="Hosted video is unpublished"
      description="Reels, live streams, and video uploads are not available on this page."
      details="This preview does not invent view counts, LIVE badges, or playable catalog items. Watch-to-earn payouts stay disabled."
      primaryHref="/reels"
      primaryLabel="Open reels"
      secondaryHref="/watch-earn"
      secondaryLabel="Watch preview"
    />
  );
}

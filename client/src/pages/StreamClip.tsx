import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function StreamClip() {
  return (
    <HonestPreviewPage
      feature="Stream clips"
      title="Clip publishing is unpublished"
      description="This page does not invent trending clips or complete a fake create action."
      details="Open Streaming for real stream records, or the VOD archive for stored replays when they exist."
      primaryHref="/streaming"
      primaryLabel="Open streaming"
      secondaryHref="/vod-archive"
      secondaryLabel="VOD archive"
    />
  );
}

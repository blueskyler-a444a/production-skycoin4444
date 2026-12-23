import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreateAudio() {
  return (
    <HonestPreviewPage
      feature="Audio creator"
      title="Audio publishing is unpublished"
      description="This page does not invent recordings, durations, or saved audio drafts."
      details="No audio upload pipeline is connected. Open creator studio for published creator tools."
      primaryHref="/creator-studio"
      primaryLabel="Creator studio"
      secondaryHref="/social"
      secondaryLabel="Open Social"
    />
  );
}

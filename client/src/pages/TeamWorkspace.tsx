import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TeamWorkspace() {
  return (
    <HonestPreviewPage
      feature="Team workspace"
      title="Team workspace is unpublished"
      description="This page does not invent channels, members, tasks, files, unread counts, or activity analytics."
      details="No stored team workspace is connected. Open Community for published groups, or Messages for stored conversations."
      primaryHref="/community"
      primaryLabel="Open Community"
      secondaryHref="/messages"
      secondaryLabel="Open Messages"
    />
  );
}

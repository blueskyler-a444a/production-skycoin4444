import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AgeGate() {
  return (
    <HonestPreviewPage
      feature="Age gate"
      title="Age-gated content is unpublished"
      description="This page does not unlock a mock adult catalog after a session checkbox."
      details="There is no published age-gated feed to enter. Open Explore for public posts."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

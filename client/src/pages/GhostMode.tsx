import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GhostMode() {
  return (
    <HonestPreviewPage
      feature="Ghost Mode"
      title="Ghost Mode is unpublished"
      description="This page does not invent fingerprint masks, substitute identities, or invisibility claims."
      details="No browser fingerprint randomizer, identity rotator, or tracker-blocking service is operated by this build. Do not treat this preview as a verified privacy control."
      primaryHref="/privacy"
      primaryLabel="Privacy"
    />
  );
}

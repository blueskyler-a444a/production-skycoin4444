import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function PrivacyVault() {
  return (
    <HonestPreviewPage
      feature="Privacy vault"
      title="Privacy vault tools are unpublished"
      description="This page does not invent privacy scores, scan results, fingerprint protection, or relay coverage."
      details="Ghost Mode, Shadow Relay, Tor Bridge, and tracker scans stay disabled until independently reviewed. Do not treat this preview as a verified privacy control."
      primaryHref="/explore"
      primaryLabel="Open Explore"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TorBridge() {
  return (
    <HonestPreviewPage
      feature="Tor bridge"
      title="Tor bridges are unpublished"
      description="This page does not invent active bridge addresses, fingerprints, or onion bookmarks."
      details="No Tor relay or bridge service is operated by this build."
      primaryHref="/privacy"
      primaryLabel="Privacy"
    />
  );
}

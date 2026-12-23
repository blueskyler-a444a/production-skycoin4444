import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DecentralizedIdentity() {
  return (
    <HonestPreviewPage
      feature="Decentralized identity"
      title="DID records and verifiable credentials are unpublished"
      description="This page does not invent a DID, KYC level, linked wallets, or zero-knowledge claims."
      details="No verified identity issuer is connected. Stored account settings remain available, and regulated KYC stays unpublished."
      primaryHref="/settings"
      primaryLabel="Open settings"
      secondaryHref="/compliance-center"
      secondaryLabel="Compliance center"
    />
  );
}

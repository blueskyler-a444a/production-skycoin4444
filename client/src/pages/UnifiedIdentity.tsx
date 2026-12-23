import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function UnifiedIdentity() {
  return (
    <HonestPreviewPage
      feature="Unified identity"
      title="Identity balances are unpublished"
      description="This page does not invent follower counts, wallet balances, reputation scores, or DID records."
      details="Account identity stays on the signed-in profile. No synthetic net-worth figure is published here."
      primaryHref="/profile"
      primaryLabel="Profile"
    />
  );
}

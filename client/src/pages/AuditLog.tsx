import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AuditLog() {
  return (
    <HonestPreviewPage
      feature="Audit log"
      title="Audit events are unpublished"
      description="This page does not invent users, IP addresses, stake events, NFT mints, or swap records."
      details="No immutable audit trail is published here. Stored moderation records remain on the admin review path when an operator is signed in."
      primaryHref="/system-status"
      primaryLabel="System status"
    />
  );
}

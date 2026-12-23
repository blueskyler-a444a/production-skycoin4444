import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TrustSystem() {
  return (
    <HonestPreviewPage
      feature="Trust system"
      title="Trust scores and audit events are unpublished"
      description="This page does not invent average trust, flagged accounts, payment audits, or a live all-clear status."
      details="No verified trust-scoring or fraud-audit source is connected. Open trust and safety for stored moderation records."
      primaryHref="/trust-safety"
      primaryLabel="Trust and safety"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

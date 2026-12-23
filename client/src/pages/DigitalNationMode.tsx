import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DigitalNationMode() {
  return (
    <HonestPreviewPage
      feature="Digital nation"
      title="Digital nation figures are unpublished"
      description="This page does not invent citizen counts, treasury allocations, staking requirements, or APY proposals."
      details="Governance previews may exist elsewhere. This route does not publish a live nation treasury or citizenship ledger."
      primaryHref="/governance"
      primaryLabel="Governance preview"
    />
  );
}

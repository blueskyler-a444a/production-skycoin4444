import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GovernanceWizard() {
  return (
    <HonestPreviewPage
      feature="Governance proposal wizard"
      title="Proposal submission is unpublished"
      description="This wizard does not invent a SKY444 stake, a live voting period, or a submitted community proposal."
      details="Recorded proposals appear on Governance after they are stored. Token voting and treasury actions stay disabled while financial features are off."
      primaryHref="/governance"
      primaryLabel="Open governance"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

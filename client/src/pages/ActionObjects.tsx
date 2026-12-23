import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ActionObjects() {
  return (
    <HonestPreviewPage
      feature="Action objects"
      title="Action objects are unpublished"
      description="This page does not invent wallet balances, income events, tips, or staking yield."
      details="Paid actions stay disabled while financial features are off. Open the wallet page for stored balances only."
      primaryHref="/wallet"
      primaryLabel="Open wallet"
      secondaryHref="/dashboard"
      secondaryLabel="Dashboard"
    />
  );
}

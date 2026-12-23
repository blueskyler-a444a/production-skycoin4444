import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function EconomicLayer() {
  return (
    <HonestPreviewPage
      feature="Economic ledger"
      title="Economic ledger is disabled"
      description="This page does not invent SKY444 balances, welcome bonuses, earned totals, fees, or a rich list."
      details="Ledger credits, welcome bonuses, and treasury figures stay off while financial features are disabled."
      primaryHref="/wallet"
      primaryLabel="Open wallet"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

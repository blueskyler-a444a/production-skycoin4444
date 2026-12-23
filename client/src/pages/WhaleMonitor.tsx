import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function WhaleMonitor() {
  return (
    <HonestPreviewPage
      feature="Whale monitor"
      title="Whale monitor unavailable"
      description="No live large-transaction feed is published."
      details="This page does not simulate buys, sells, wallets, or USD impacts. Token balances and market surveillance stay unpublished while financial features are disabled."
      primaryHref="/wallet"
      primaryLabel="Open wallet preview"
    />
  );
}

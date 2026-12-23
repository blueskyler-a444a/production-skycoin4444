import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function UnifiedPaymentLedger() {
  return (
    <HonestPreviewPage
      feature="Payment ledger"
      title="Payment ledger totals are unpublished"
      description="This page does not invent tips, subscriptions, marketplace revenue, or daily charts."
      details="No stored payout ledger is published while financial features stay disabled."
      primaryHref="/wallet"
      primaryLabel="Wallet preview"
    />
  );
}

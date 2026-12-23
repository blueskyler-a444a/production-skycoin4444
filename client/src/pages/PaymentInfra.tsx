import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function PaymentInfra() {
  return (
    <HonestPreviewPage
      feature="Payment infrastructure"
      title="Payment figures are unpublished"
      description="This page does not invent revenue, AI cost, net profit, or transaction history."
      details="Payments stay fail-closed while financial features are disabled."
      primaryHref="/wallet"
      primaryLabel="Wallet preview"
    />
  );
}

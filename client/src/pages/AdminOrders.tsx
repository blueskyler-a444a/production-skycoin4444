import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AdminOrders() {
  return (
    <HonestPreviewPage
      feature="Admin orders"
      title="Admin orders are unpublished"
      description="This page does not invent buyers, SKUs, payment methods, fees, tax, or completed order totals."
      details="Marketplace checkout stays disabled, so no stored order ledger is published here."
      primaryHref="/marketplace"
      primaryLabel="Open marketplace"
      secondaryHref="/admin"
      secondaryLabel="Admin"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SkyStore() {
  return (
    <HonestPreviewPage
      feature="Sky Store"
      title="Store checkout is disabled"
      description="This page does not list sample products, reviews, stock counts, or cart totals."
      details="No order can be placed while financial features are off. Marketplace preview remains available without checkout."
      primaryHref="/marketplace"
      primaryLabel="Marketplace preview"
      secondaryHref="/payments"
      secondaryLabel="Payment status"
    />
  );
}

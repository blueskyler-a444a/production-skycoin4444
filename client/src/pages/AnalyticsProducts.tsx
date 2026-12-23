import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AnalyticsProducts() {
  return (
    <HonestPreviewPage
      feature="Analytics products"
      title="Analytics products are unpublished"
      description="This page does not invent subscriber counts, monthly prices, or data-product catalogs."
      details="Paid analytics products are disabled while financial features stay off."
      primaryHref="/analytics"
      primaryLabel="Open analytics"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

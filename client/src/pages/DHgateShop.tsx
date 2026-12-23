import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DHgateShop() {
  return (
    <HonestPreviewPage
      feature="DHgate shop"
      title="Supplier checkout is disabled"
      description="Product orders, affiliate redirects, and platform fees are not available."
      details="This page does not list unverified supplier inventory or process payments. Marketplace browsing remains a preview while checkout stays off."
      primaryHref="/marketplace"
      primaryLabel="Open marketplace preview"
    />
  );
}

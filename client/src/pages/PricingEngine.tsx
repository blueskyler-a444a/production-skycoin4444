import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function PricingEngine() {
  return (
    <HonestPreviewPage
      feature="Pricing engine"
      title="Pricing tiers are unpublished"
      description="This page does not invent action prices, conversion rates, or paid upsell offers."
      details="No paid plan or conversion experiment is published in this build."
      primaryHref="/explore"
      primaryLabel="Open Explore"
    />
  );
}

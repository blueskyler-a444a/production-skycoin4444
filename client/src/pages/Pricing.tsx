import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Pricing() {
  return (
    <HonestPreviewPage
      feature="Pricing"
      title="Plan prices are unpublished"
      description="This page does not offer a paid monthly plan, a free trial, card checkout, or SKY444 revenue sharing."
      details="Checkout stays disabled while financial features are off. No subscription is collected from this preview."
      primaryHref="/payments"
      primaryLabel="Payment status"
      secondaryHref="/explore"
      secondaryLabel="Explore"
    />
  );
}

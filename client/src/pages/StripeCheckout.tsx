import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function StripeCheckout() {
  return (
    <HonestPreviewPage
      feature="Checkout"
      title="Checkout is not available"
      description="No card charge, plan catalog, promo code, or mock payment success is offered from this page."
      details="Payments stay disabled until provider configuration, legal terms, and end-to-end tests are complete."
      primaryHref="/payments"
      primaryLabel="Payment status"
      secondaryHref="/ecosystem"
      secondaryLabel="Explore free experiences"
    />
  );
}

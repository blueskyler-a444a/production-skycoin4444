import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Subscriptions() {
  return (
    <HonestPreviewPage
      feature="Subscriptions"
      title="Paid subscriptions are disabled"
      description="This preview does not list billed plans, saved cards, or monthly spend."
      details="Upgrade, billing, and creator subscription checkout stay unavailable until payment processing is independently reviewed."
      primaryHref="/payments"
      primaryLabel="Payment status"
      secondaryHref="/profile"
      secondaryLabel="Open profile"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreatorMonetization() {
  return (
    <HonestPreviewPage
      feature="Creator monetization"
      title="Creator payouts are disabled"
      description="Subscriptions, tips, paid posts, stream gifts, and affiliate earnings are not processed in this preview."
      details="No revenue chart is generated, and no monetization feature is marked active. Open Payments for the current billing status, or the creator dashboard for stored account records."
      primaryHref="/payments"
      primaryLabel="Payment status"
      secondaryHref="/creator"
      secondaryLabel="Open creator dashboard"
    />
  );
}

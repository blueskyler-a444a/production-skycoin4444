import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function PayoutDashboard() {
  return (
    <HonestPreviewPage
      feature="Payouts"
      title="Creator payouts are disabled"
      description="This page does not publish earnings, payout history, or growth percentages."
      details="No withdrawal can be requested while financial features are off. Creator tools remain available for posts and profile work."
      primaryHref="/payments"
      primaryLabel="Payment status"
      secondaryHref="/creator"
      secondaryLabel="Creator dashboard"
    />
  );
}

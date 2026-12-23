import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function StreamGifting() {
  return (
    <HonestPreviewPage
      feature="Stream gifting"
      title="Stream gifts are disabled"
      description="This page does not show LIVE viewer counts, gift feeds, or a spendable balance."
      details="Gift sending and top-ups stay off while financial features are disabled."
      primaryHref="/streaming"
      primaryLabel="Open streaming"
      secondaryHref="/payments"
      secondaryLabel="Payment status"
    />
  );
}

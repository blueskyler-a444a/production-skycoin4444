import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function LiveGifting() {
  return (
    <HonestPreviewPage
      feature="Live gifting"
      title="Stream gifts are disabled"
      description="This preview does not keep a gift balance, leaderboard, or creator earnings total."
      details="Tips, gifts, and payouts stay off while financial features are disabled. Use Social or Streaming for public activity that is actually stored."
      primaryHref="/payments"
      primaryLabel="Payment status"
      secondaryHref="/streaming"
      secondaryLabel="Open streaming"
    />
  );
}

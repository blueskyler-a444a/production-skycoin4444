import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Beta() {
  return (
    <HonestPreviewPage
      feature="Beta program"
      title="Beta rewards are unpublished"
      description="This page does not offer SKY444 bonuses, fee discounts, staking gates, or live trading signals."
      details="The current build is an early-access evaluation preview. Financial features stay disabled."
      primaryHref="/about"
      primaryLabel="About this preview"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

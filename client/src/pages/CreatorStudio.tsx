import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreatorStudio() {
  return (
    <HonestPreviewPage
      feature="Creator studio"
      title="Studio monetization is disabled"
      description="This page does not invent view, follower, revenue, or engagement totals."
      details="Publishing stays on Social. Subscriptions, tips, paid content, and NFT minting remain disabled while financial features are off."
      primaryHref="/social"
      primaryLabel="Open Social"
      secondaryHref="/creator"
      secondaryLabel="Open creator dashboard"
    />
  );
}

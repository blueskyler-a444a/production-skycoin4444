import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function NSFWPlatform() {
  return (
    <HonestPreviewPage
      feature="ShadowFans"
      title="ShadowFans is unpublished"
      description="This page does not invent creators, subscriber counts, payouts, or token balances."
      details="Adult creator payouts and catalogs are unpublished. Financial features stay disabled."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

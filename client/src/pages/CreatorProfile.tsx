import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CreatorProfile() {
  return (
    <HonestPreviewPage
      feature="Creator pages"
      title="Creator storefronts are unpublished"
      description="This route does not invent subscriber counts, paid tiers, or locked posts."
      details="Open a real profile from Explore or Social. Paid subscriptions stay disabled in this preview."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/social"
      secondaryLabel="Open Social"
    />
  );
}

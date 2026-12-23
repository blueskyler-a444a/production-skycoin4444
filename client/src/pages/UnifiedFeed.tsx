import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function UnifiedFeed() {
  return (
    <HonestPreviewPage
      feature="Unified feed"
      title="Unified feed posts are unpublished"
      description="This page does not invent social posts, live viewer counts, marketplace listings, dating matches, NFT drops, or engagement totals."
      details="The public feed lives on Social. Generated catalog posts stay quarantined."
      primaryHref="/social"
      primaryLabel="Open social"
      secondaryHref="/explore"
      secondaryLabel="Explore"
    />
  );
}

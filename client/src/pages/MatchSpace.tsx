import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MatchSpace() {
  return (
    <HonestPreviewPage
      feature="Match space"
      title="Match space is unpublished"
      description="This page does not invent relationship graphs, compatibility percentages, or swipe results."
      details="Open Explore to browse public profiles. Dating matching is not a live product."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/dating"
      secondaryLabel="Dating status"
    />
  );
}

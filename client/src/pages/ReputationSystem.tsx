import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ReputationSystem() {
  return (
    <HonestPreviewPage
      feature="Reputation system"
      title="Reputation rankings are unpublished"
      description="This page does not invent creator scores, leaderboards, or trust badges."
      details="Open Explore to browse stored public profiles. No reputation index is published."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/leaderboard"
      secondaryLabel="Leaderboard"
    />
  );
}

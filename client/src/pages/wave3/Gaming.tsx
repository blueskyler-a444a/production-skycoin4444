import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GamingPage() {
  return (
    <HonestPreviewPage
      feature="Gaming hub"
      title="Gaming sessions are unpublished"
      description="This page does not invent scores, wins, rewards, or leaderboard ranks."
      details="Play buttons that recorded random scores are disabled. Open Arcade for the disabled wagering list."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/achievements"
      secondaryLabel="Achievements"
    />
  );
}

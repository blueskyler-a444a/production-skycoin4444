import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Gaming() {
  return (
    <HonestPreviewPage
      feature="Gaming hub"
      title="Play-to-earn is disabled"
      description="This page does not claim live P2E status, SKY444 prizes, or token jackpots."
      details="Casual games remain available from Arcade. Token rewards, wagering, and prize pools stay disabled while financial features are off."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/school"
      secondaryLabel="Open Sky School"
    />
  );
}

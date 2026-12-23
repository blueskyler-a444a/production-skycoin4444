import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GameBlackjack() {
  return (
    <HonestPreviewPage
      feature="Blackjack"
      title="Blackjack wagering is disabled"
      description="This page does not invent SKY444 chips, bets, or hand payouts."
      details="Arcade wagering stays disabled while financial features are off. Open Arcade for the disabled-game list."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GameCrash() {
  return (
    <HonestPreviewPage
      feature="Crash"
      title="Crash wagering is disabled"
      description="This page does not invent SKY444 balances, bets, or cash-out multipliers."
      details="Arcade wagering stays disabled while financial features are off. Open Arcade for the disabled-game list."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}

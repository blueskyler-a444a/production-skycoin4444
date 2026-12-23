import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GamePlinko() {
  return (
    <HonestPreviewPage
      feature="Plinko"
      title="Plinko wagering is disabled"
      description="This page does not invent SKY444 balances, wagers, or drop payouts."
      details="Arcade wagering stays disabled while financial features are off. Open Arcade for the disabled-game list."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}

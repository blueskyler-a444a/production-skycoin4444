import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GameFiQuestBoard() {
  return (
    <HonestPreviewPage
      feature="Quest board"
      title="Quest rewards are disabled"
      description="This page does not invent quest progress, SKY444 earnings, or wallet payouts."
      details="Daily quests and token claims stay disabled while financial features are off. Open Arcade for casual games that do not pay tokens."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}

import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Retention() {
  return (
    <HonestPreviewPage
      feature="Retention and loyalty"
      title="Streak rewards are unpublished"
      description="This page does not invent day streaks, loyalty tiers, SKY444 milestone payouts, quest completions, or badge unlocks."
      details="In-memory check-ins are not stored progress. Token rewards stay disabled while financial features are off."
      primaryHref="/quests"
      primaryLabel="Quest status"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}

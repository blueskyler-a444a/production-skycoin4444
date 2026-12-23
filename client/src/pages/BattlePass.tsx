import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function BattlePass() {
  return (
    <HonestPreviewPage
      feature="Battle pass"
      title="Battle pass rewards are disabled"
      description="This page does not invent tiers, XP, SKY444 rewards, or premium upgrades."
      details="Gamification payouts stay disabled while financial features are off."
      primaryHref="/gaming"
      primaryLabel="Gaming status"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}

import { GuestQuickGame } from "@/components/guest/GuestQuickGame";

export default function GameDice() {
  return <GuestQuickGame game="dice" title="Dice" blurb="Call over or under 50. Dice wagering is disabled for real value." picks={[{ id: "over", label: "Over 50" }, { id: "under", label: "Under 50" }]} />;
}

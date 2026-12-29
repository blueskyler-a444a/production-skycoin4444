import { GuestQuickGame } from "@/components/guest/GuestQuickGame";

export default function GameRoulette() {
  return (
    <GuestQuickGame
      game="roulette"
      title="Roulette"
      blurb="Pick red, black, or a lucky number."
      picks={[{ id: "red", label: "Red" }, { id: "black", label: "Black" }, { id: "7", label: "Lucky 7" }]}
    />
  );
}

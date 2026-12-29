import { GuestQuickGame } from "@/components/guest/GuestQuickGame";

export default function GameCoinflip() {
  return <GuestQuickGame game="coinflip" title="Coin Flip" blurb="Heads or tails with an instant reveal." picks={[{ id: "heads", label: "Heads" }, { id: "tails", label: "Tails" }]} />;
}

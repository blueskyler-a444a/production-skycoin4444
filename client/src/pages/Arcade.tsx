import CasinoLobby from "./CasinoLobby";

/** Guest arcade and casino lobby. Blackjack first. featured-blackjack. Wagering disabled for real value. */
export default function Arcade() {
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden">
      <CasinoLobby />
    </div>
  );
}

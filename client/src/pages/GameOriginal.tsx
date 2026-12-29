import { GameEngineShell } from "@/components/game-engine/GameEngineShell";
import { OriginalsGame } from "@/components/game-engine/OriginalsGame";

const COPY = {
  mines: { eyebrow: "CRYPTO ORIGINAL", title: "Mines", blurb: "Clear gems and cash out before a mine." },
  limbo: { eyebrow: "CRYPTO ORIGINAL", title: "Limbo", blurb: "Beat the target multiplier." },
  hilo: { eyebrow: "CRYPTO ORIGINAL", title: "Hi-Lo", blurb: "Call higher or lower and ride the streak." },
  keno: { eyebrow: "CRYPTO ORIGINAL", title: "Keno", blurb: "Pick numbers and match the draw." },
  towers: { eyebrow: "CRYPTO ORIGINAL", title: "Dragon Tower", blurb: "Climb rows and cash out before a trap." },
  wheel: { eyebrow: "CRYPTO ORIGINAL", title: "Multiplier Wheel", blurb: "Spin a risk wheel for demo multipliers." },
  diamonds: { eyebrow: "CRYPTO ORIGINAL", title: "Diamonds", blurb: "Match gem colors on a five-stone draw." },
} as const;

export function GameOriginal({ game }: { game: keyof typeof COPY }) {
  const copy = COPY[game];
  return (
    <GameEngineShell eyebrow={copy.eyebrow} title={copy.title} blurb={copy.blurb}>
      {({ token, chips, refresh }) => <OriginalsGame game={game} token={token} chips={chips} onSettled={refresh} />}
    </GameEngineShell>
  );
}

export default function GameMines() {
  return <GameOriginal game="mines" />;
}
export function GameLimbo() { return <GameOriginal game="limbo" />; }
export function GameHilo() { return <GameOriginal game="hilo" />; }
export function GameKeno() { return <GameOriginal game="keno" />; }
export function GameTowers() { return <GameOriginal game="towers" />; }
export function GameWheel() { return <GameOriginal game="wheel" />; }
export function GameDiamonds() { return <GameOriginal game="diamonds" />; }

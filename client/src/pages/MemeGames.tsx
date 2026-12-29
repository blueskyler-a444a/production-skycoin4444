import { GuestCrashGame } from "@/components/guest/GuestCrashGame";
import { GuestPlinkoGame } from "@/components/guest/GuestPlinkoGame";
import { GuestQuickGame } from "@/components/guest/GuestQuickGame";
import { MemeCoinDisclaimer } from "@/components/MemeCoinDisclaimer";

function SkinBanner({ art, title, blurb }: { art: string; title: string; blurb: string }) {
  return (
    <div className="container mx-auto max-w-3xl space-y-3 px-4 pt-6">
      <div className="flex items-center gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-3">
        <img src={art} alt="" className="h-16 w-16 rounded-2xl" />
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-amber-200">DEMO CHIPS ONLY</p>
          <h1 className="text-2xl font-black">{title}</h1>
          <p className="text-sm text-white/60">{blurb}</p>
        </div>
      </div>
      <MemeCoinDisclaimer compact />
    </div>
  );
}

export function DogeMoonGame() {
  return (
    <div>
      <SkinBanner art="/media/doge-shiba.svg" title="Doge to the Moon" blurb="Crash variant on the shared guest engine. Original Shiba-style art. No cash value." />
      <GuestCrashGame skinTitle="Doge to the Moon" />
    </div>
  );
}

export function DogeFlipGame() {
  return (
    <div>
      <SkinBanner art="/media/doge-shiba.svg" title="Doge Coin Flip" blurb="Heads or tails with demo chips." />
      <GuestQuickGame game="coinflip" title="Doge Coin Flip" blurb="Call the flip. Demo chips only." picks={[{ id: "heads", label: "Heads" }, { id: "tails", label: "Tails" }]} />
    </div>
  );
}

export function DogePlinkoGame() {
  return (
    <div>
      <SkinBanner art="/media/doge-shiba.svg" title="Doge Plinko" blurb="Same Plinko math, Shiba-style skin." />
      <GuestPlinkoGame skinTitle="Doge Plinko" />
    </div>
  );
}

export function TrumpFlipGame() {
  return (
    <div>
      <SkinBanner art="/media/meme-coin-generic.svg" title="Meme Coin Flip" blurb="Generic coin styling. No likeness, logos, or endorsement." />
      <GuestQuickGame game="coinflip" title="Meme Coin Flip" blurb="Call the flip. Demo chips only." picks={[{ id: "heads", label: "Heads" }, { id: "tails", label: "Tails" }]} />
    </div>
  );
}

export function TrumpPlinkoGame() {
  return (
    <div>
      <SkinBanner art="/media/meme-coin-generic.svg" title="Meme Coin Plinko" blurb="Generic coin styling on the shared Plinko engine." />
      <GuestPlinkoGame skinTitle="Meme Coin Plinko" />
    </div>
  );
}

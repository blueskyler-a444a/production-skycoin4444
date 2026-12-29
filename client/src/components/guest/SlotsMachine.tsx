import { useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { prefersReducedMotion, readMutePreference } from "@/lib/guestPlay";
import { CASINO_CHARITY_NOTE } from "@shared/guest-casino";
import { SLOT_SKINS } from "@shared/guest-slots";
import { GuestSignInPrompt } from "@/components/guest/GuestPlayChrome";
import { friendlyGuestPlayError } from "@/lib/guestPlayError";
import { GameImpactResult } from "@/components/GameImpactResult";

export function SlotsMachine({ token, chips, onSettled }: { token: string | null; chips: number; onSettled?: () => void }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const jackpot = trpc.guestPlay.jackpot.useQuery(undefined, { refetchInterval: 8000 });
  const [wager, setWager] = useState(5);
  const [reels, setReels] = useState<3 | 5>(3);
  const [skin, setSkin] = useState<(typeof SLOT_SKINS)[number]["id"]>("sky-neon");
  const [spinning, setSpinning] = useState(false);
  const [last, setLast] = useState<any>(null);
  const [prompt, setPrompt] = useState(false);
  const spin = trpc.guestPlay.spinSlots.useMutation();
  const soundOn = !readMutePreference();
  const shown = last?.reels ?? Array.from({ length: reels }, () => "★");

  const run = async () => {
    if (!token) return;
    setSpinning(true);
    let result;
    try {
      result = await spin.mutateAsync({ token, wager, reels, skin, clientSeed: "guest-slots" });
      setLast(result);
    } catch (error) {
      setLast({ success: false, message: friendlyGuestPlayError(error) });
      setSpinning(false);
      return;
    }
    if (result.success) {
      playArcadeTone(result.payout > 0 ? "win" : "lose", soundOn);
      if (result.payout > 0) burstConfetti(stageRef.current);
      if (result.promptSignIn) setPrompt(true);
      onSettled?.();
      jackpot.refetch();
    }
    window.setTimeout(() => setSpinning(false), prefersReducedMotion() ? 0 : 700);
  };

  return (
    <section ref={stageRef} className={`relative overflow-hidden rounded-[28px] border border-amber-300/20 p-3 sm:p-5 slot-skin-${skin}`} data-testid="slots-machine">
      <div className="rounded-2xl border border-pink-300/20 bg-black/30 p-4" data-testid="slots-jackpot-meter">
        <p className="text-xs text-pink-100/70">Progressive charity demo pot</p>
        <p className="text-3xl font-black text-pink-200">{jackpot.data?.meter ?? 444}</p>
        <div className="mt-2 h-2 rounded-full bg-white/10">
          <div className="h-2 rounded-full bg-pink-400" style={{ width: `${Math.min(100, ((jackpot.data?.meter ?? 444) % 1000) / 10)}%` }} />
        </div>
        <p className="mt-2 text-[11px] leading-5 text-white/50">{CASINO_CHARITY_NOTE}</p>
        {last?.charityShare != null ? <p className="mt-1 text-xs text-pink-100">This spin modeled {last.charityShare} demo chips as charity share · $0 cash donated.</p> : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setReels(3)} className={`rounded-full px-3 py-2 text-sm ${reels === 3 ? "bg-amber-300 text-black" : "border border-white/10"}`}>3-reel</button>
        <button type="button" onClick={() => setReels(5)} className={`rounded-full px-3 py-2 text-sm ${reels === 5 ? "bg-amber-300 text-black" : "border border-white/10"}`}>5-reel</button>
        {SLOT_SKINS.map((item) => (
          <button key={item.id} type="button" onClick={() => setSkin(item.id)} className={`rounded-full px-3 py-2 text-sm ${skin === item.id ? "bg-cyan-400/20 text-cyan-100" : "border border-white/10"}`}>{item.title}</button>
        ))}
      </div>

      <div className={`mt-4 grid gap-2 ${reels === 5 ? "grid-cols-5" : "grid-cols-3"}`}>
        {shown.map((symbol: string, index: number) => (
          <div key={`${symbol}-${index}`} className={`slot-reel ${spinning && !prefersReducedMotion() ? "slot-reel-spin" : ""}`}>{symbol}</div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {[1, 5, 10, 25, 50].map((chip) => (
          <button key={chip} type="button" onClick={() => setWager(chip)} className={`h-12 rounded-full text-sm font-bold ${wager === chip ? "bg-amber-300 text-black" : "border border-amber-200/30"}`}>{chip}</button>
        ))}
      </div>
      <div className="sticky bottom-20 z-10 mt-4 sm:static">
        <button type="button" data-testid="slots-spin" disabled={!token || spin.isPending} onClick={() => void run()} className="h-12 w-full rounded-xl bg-amber-300 font-black text-black disabled:opacity-40">
          {spin.isPending ? "Spinning…" : "Spin reels"}
        </button>
      </div>
      {last && !last.success ? <p className="mt-3 text-sm text-amber-200">{last.message}</p> : null}
      {last?.success ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm" data-testid="slots-result">
          <p className="font-semibold">{last.payout > 0 ? "Win" : "No line"} · payout {last.payout} demo chips{last.jackpotWin ? ` · jackpot ${last.jackpotWin}` : ""}</p>
          {last.near ? <p className="mt-1 text-amber-200">Near miss — matching reels locked in.</p> : null}
          <p className="mt-2 break-all font-mono text-[11px] text-white/45">Hash {last.serverSeedHash}</p>
          <Link href="/fair" className="mt-2 inline-block text-cyan-200 underline">Verify this spin</Link>
          <GameImpactResult won={Number(last.payout) > 0} winRef={`slots:${last.nonce ?? last.serverSeedHash}`} />
        </div>
      ) : null}
      <p className="mt-3 text-center text-xs text-white/40">Balance {chips} demo chips · jackpot is demo chips with $0 cash value</p>
      <div className="mt-3"><GuestSignInPrompt show={prompt} onClose={() => setPrompt(false)} /></div>
    </section>
  );
}

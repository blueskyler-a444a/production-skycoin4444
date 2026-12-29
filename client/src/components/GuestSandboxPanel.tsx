import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { burstConfetti, playArcadeTone } from "@/lib/arcadeFx";
import { celebrate } from "@/lib/celebrationFx";
import { emitRewardBurst } from "@/lib/rewardFx";
import { readGuestSandboxCache, writeGuestSandboxCache } from "@/lib/guestSandbox";
import { GUEST_SANDBOX_DISCLAIMER, GUEST_SANDBOX_MAX_SPINS } from "@shared/guest-sandbox";
import { GuestClaimModal } from "@/components/GuestClaimModal";

const SYMBOL_GLYPH: Record<string, string> = {
  cherry: "🍒",
  lemon: "🍋",
  star: "★",
  charity: "♥",
  jackpot: "444",
};

export function GuestSandboxPanel() {
  const { isAuthenticated } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const stageRef = useRef<HTMLElement | null>(null);
  const start = trpc.guest.start.useMutation();
  const spin = trpc.guest.spin.useMutation();
  const state = trpc.guest.state.useQuery(
    { token: token ?? "pending-guest-token-placeholder" },
    { enabled: Boolean(token) && !isAuthenticated, refetchOnWindowFocus: false },
  );

  useEffect(() => {
    if (isAuthenticated) return;
    const cached = readGuestSandboxCache();
    start.mutate(
      { token: cached?.token },
      {
        onSuccess: (result) => {
          setToken(result.token);
          writeGuestSandboxCache({
            token: result.token,
            nonce: result.nonce,
            spinsUsed: result.spinsUsed,
            pendingWinnings: result.pendingWinnings,
            charityPoints: result.charityPoints,
          });
        },
      },
    );
    // Start once per guest visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const snapshot = state.data && "success" in state.data && state.data.success ? state.data : start.data;
  const lastSpin = snapshot && "lastSpin" in snapshot ? snapshot.lastSpin : null;
  const pending = snapshot?.pendingWinnings ?? 0;
  const remaining = snapshot?.spinsRemaining ?? GUEST_SANDBOX_MAX_SPINS;
  const reels = useMemo(() => {
    const symbol = lastSpin?.symbol ?? "star";
    return [symbol, symbol, lastSpin ? symbol : "charity"];
  }, [lastSpin]);

  if (isAuthenticated) return null;

  const play = () => {
    if (!token || remaining <= 0 || spinning) {
      if (remaining <= 0) setClaimOpen(true);
      return;
    }
    setSpinning(true);
    playArcadeTone("click", soundOn);
    spin.mutate(
      { token },
      {
        onSuccess: (result) => {
          window.setTimeout(() => {
            setSpinning(false);
            if (!result.success) return;
            writeGuestSandboxCache({
              token: result.token,
              nonce: result.nonce,
              spinsUsed: result.spinsUsed,
              pendingWinnings: result.pendingWinnings,
              charityPoints: result.charityPoints,
            });
            playArcadeTone("win", soundOn);
            burstConfetti(stageRef.current);
            celebrate("arcade-win", stageRef.current);
            emitRewardBurst({
              sky444t: result.spin.pendingSky444t,
              label: `${result.spin.label} · pending guest pot`,
            });
            state.refetch();
            if (result.showClaimModal) setClaimOpen(true);
          }, 700);
        },
        onError: () => setSpinning(false),
      },
    );
  };

  return (
    <section ref={stageRef} className="relative overflow-x-hidden rounded-2xl border border-amber-300/25 bg-[linear-gradient(180deg,rgba(251,191,36,0.12),transparent)] p-4 sm:p-5" data-testid="guest-sandbox-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-200">Try before you PGP</p>
          <h2 className="mt-1 text-2xl font-black">3 free demo charity wager spins</h2>
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            Instant sandbox plays with real reel motion and charity-impact feedback. Pending guest winnings cap at 50 SKY444T.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 px-3 py-2 text-right">
          <p className="font-mono text-[10px] text-white/40">Pending Guest Winnings</p>
          <p className="font-mono text-2xl text-amber-200">{pending} / 50</p>
        </div>
      </div>

      <div className={`mt-4 grid grid-cols-3 gap-2 ${spinning ? "animate-pulse" : ""}`}>
        {reels.map((symbol, index) => (
          <div key={`${symbol}-${index}`} className="flex h-24 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-3xl">
            {SYMBOL_GLYPH[symbol] ?? "★"}
          </div>
        ))}
      </div>

      {lastSpin && (
        <p className="mt-3 text-sm text-emerald-200">
          {lastSpin.label}: +{lastSpin.pendingSky444t} pending SKY444T · +{lastSpin.charityPoints} charity impact
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={play}
          disabled={spinning || start.isPending}
          className="rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-[#07090d] disabled:opacity-50"
        >
          {remaining > 0 ? `Spin demo · ${remaining} left` : "Demo spins complete"}
        </button>
        <button
          type="button"
          onClick={() => setClaimOpen(true)}
          className="rounded-full border border-amber-300/40 px-4 py-2 text-sm text-amber-100"
        >
          Claim 50 SKY444T
        </button>
        <Link href="/signup?claimGuestBonus=1" className="rounded-full border border-white/10 px-4 py-2 text-sm">
          1-Tap Key
        </Link>
        <label className="ml-auto flex items-center gap-2 font-mono text-[11px] text-white/50">
          <input type="checkbox" checked={soundOn} onChange={(event) => setSoundOn(event.target.checked)} />
          SFX
        </label>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-white/45">{GUEST_SANDBOX_DISCLAIMER}</p>
      <GuestClaimModal open={claimOpen} pendingWinnings={pending} onClose={() => setClaimOpen(false)} />
    </section>
  );
}

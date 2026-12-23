import { Link } from "wouter";
import { GUEST_SANDBOX_DISCLAIMER } from "@shared/guest-sandbox";

export function GuestClaimModal({
  open,
  pendingWinnings,
  onClose,
}: {
  open: boolean;
  pendingWinnings: number;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[130] flex items-end justify-center bg-black/70 p-3 sm:items-center" data-testid="guest-claim-modal">
      <div className="w-full max-w-md overflow-x-hidden rounded-2xl border border-amber-300/30 bg-[#07090d] p-5 text-white shadow-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-200">Claim your winnings</p>
        <h2 className="mt-2 text-2xl font-black">Claim Your Winnings with 1-Tap Key</h2>
        <p className="mt-2 text-sm text-white/70">
          Your guest pot is holding {pendingWinnings} pending SKY444T. Generate a 1-Tap Browser PGP Key to credit the 50 SKY444T welcome bonus once.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/signup?claimGuestBonus=1" className="rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-[#07090d]">
            Claim 50 SKY444T
          </Link>
          <button type="button" className="rounded-full border border-white/15 px-4 py-2 text-sm" onClick={onClose}>
            Keep browsing
          </button>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-white/45">{GUEST_SANDBOX_DISCLAIMER}</p>
      </div>
    </div>
  );
}

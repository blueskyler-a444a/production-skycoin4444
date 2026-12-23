import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { GUEST_SANDBOX_DISCLAIMER } from "@shared/guest-sandbox";

export function GuestBrowseCta({ surface }: { surface: string }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return null;
  return (
    <div className="overflow-x-hidden rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4" data-testid="guest-browse-cta">
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-200">Guest preview · {surface}</p>
      <p className="mt-2 text-sm text-white/80">
        Browse this hub freely. Spin 3 demo charity wagers on /gaming, then claim up to 50 SKY444T with a 1-Tap PGP key.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/gaming" className="rounded-full bg-amber-400/20 px-3 py-1.5 text-sm text-amber-100">Try 3 free spins</Link>
        <Link href="/signup?claimGuestBonus=1" className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-white">Claim 50 SKY444T</Link>
        <Link href="/dating" className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-white/80">Dating</Link>
        <Link href="/boards" className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-white/80">Boards</Link>
        <Link href="/shop" className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-white/80">Shop</Link>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-white/45">{GUEST_SANDBOX_DISCLAIMER}</p>
    </div>
  );
}

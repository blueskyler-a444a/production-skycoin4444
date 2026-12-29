import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { LoginHub } from "@/components/LoginHub";
import { Button } from "@/components/ui/button";

export default function SignUp() {
  const { isAuthenticated, loading } = useAuth();
  const claimGuestBonus = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("claimGuestBonus") === "1";
  const referralHandle = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") : null;

  useEffect(() => {
    if (referralHandle) window.localStorage.setItem("sky-referral-handle", referralHandle.slice(0, 50));
  }, [referralHandle]);

  if (isAuthenticated) {
    return (
      <div className="cyber-shell min-h-screen px-4 py-16 text-center">
        <p className="mb-4 text-zinc-300">You already have a session.</p>
        <Button onClick={() => window.location.assign("/dashboard")} disabled={loading}>
          Continue to SKYCOIN4444
        </Button>
        <p className="mt-6 text-sm text-zinc-500">No signup bonus, earnings, premium access, or user-count claims are implied.</p>
      </div>
    );
  }

  const ref = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") : null;

  return (
    <>
      {referralHandle && (
        <div className="mx-auto max-w-xl px-4 pt-6 text-center text-sm text-cyan-100">
          Invite from @{referralHandle}. After registration, a sandbox SKY444T referral bonus pays once a daily quest, Charity Wager, or Super Shop order completes.
        </div>
      )}
      {claimGuestBonus && (
        <div className="mx-auto max-w-xl px-4 pt-6 text-center text-sm text-amber-100">
          Create an account to claim a one-time 50 SKY444T sandbox utility credit. This is a $0-value test token, not cash, earnings, or a paid signup bonus.
        </div>
      )}
      <LoginHub initialMode="register" />
      {ref && (
        <p className="px-4 pb-8 text-center text-sm text-zinc-400">
          Referral code <span className="font-mono text-[#00ff9d]">{ref}</span> will attach after registration. Bonus pays after a daily quest, Charity Wager, or Super Shop order.
        </p>
      )}
      <p className="sr-only">Email and PGP sign-in are both available. PGP key signed-challenge login remains supported. Referral bonuses are sandbox SKY444T utility credits, not cash or a security.</p>
    </>
  );
}

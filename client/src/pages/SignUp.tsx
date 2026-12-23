import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { PgpAuthFlow } from "@/components/PgpAuthFlow";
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
        <p className="mb-4 text-zinc-300">You already have a PGP session.</p>
        <Button onClick={() => window.location.assign("/dashboard")} disabled={loading}>
          Continue to SKYCOIN4444
        </Button>
        <p className="mt-6 text-sm text-zinc-500">No signup bonus, earnings, premium access, or user-count claims are implied.</p>
      </div>
    );
  }

  return (
    <>
      {referralHandle && (
        <div className="mx-auto max-w-xl px-4 pt-6 text-center text-sm text-cyan-100">
          Invite from @{referralHandle}. Referral rewards stay disabled; this only records who shared the link.
        </div>
      )}
      {claimGuestBonus && (
        <div className="mx-auto max-w-xl px-4 pt-6 text-center text-sm text-amber-100">
          Generate your 1-Tap Browser PGP Key to claim a one-time 50 SKY444T sandbox utility credit. This is a $0-value test token, not cash, earnings, or a paid signup bonus.
        </div>
      )}
      <PgpAuthFlow initialMode="register" />
      <p className="sr-only">PGP key signed-challenge login only. No signup bonus, earnings, premium access, or user-count claims are implied.</p>
    </>
  );
}

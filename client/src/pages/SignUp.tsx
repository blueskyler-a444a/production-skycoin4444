import { useAuth } from "@/_core/hooks/useAuth";
import { PgpAuthFlow } from "@/components/PgpAuthFlow";
import { Button } from "@/components/ui/button";

export default function SignUp() {
  const { isAuthenticated, loading } = useAuth();

  if (isAuthenticated) {
    return (
      <main className="cyber-shell min-h-screen px-4 py-16 text-center">
        <p className="mb-4 text-zinc-300">You already have a PGP session.</p>
        <Button onClick={() => window.location.assign("/dashboard")} disabled={loading}>
          Continue to SKYCOIN4444
        </Button>
        <p className="mt-6 text-sm text-zinc-500">No signup bonus, earnings, premium access, or user-count claims are implied.</p>
      </main>
    );
  }

  const ref = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") : null;

  return (
    <>
      <PgpAuthFlow initialMode="register" />
      {ref && (
        <p className="px-4 pb-8 text-center text-sm text-zinc-400">
          Referral code <span className="font-mono text-[#00ff9d]">{ref}</span> will attach after PGP registration. Bonus pays after a daily quest, Charity Wager, or Super Shop order.
        </p>
      )}
      <p className="sr-only">PGP key signed-challenge login only. Referral bonuses are sandbox SKY444T utility credits, not cash or a security.</p>
    </>
  );
}

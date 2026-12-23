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

  return (
    <>
      <PgpAuthFlow initialMode="register" />
      <p className="sr-only">PGP key signed-challenge login only. No signup bonus, earnings, premium access, or user-count claims are implied.</p>
    </>
  );
}

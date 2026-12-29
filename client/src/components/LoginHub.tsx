import { useState } from "react";
import { Link } from "wouter";
import { EmailAuthFlow } from "@/components/EmailAuthFlow";
import { PgpAuthFlow } from "@/components/PgpAuthFlow";
import { Button } from "@/components/ui/button";

export function LoginHub({ initialMode }: { initialMode: "login" | "register" }) {
  const [method, setMethod] = useState<"email" | "pgp">("email");

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-8 text-[var(--noir-fg,#e8fff4)] sm:py-10">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="space-y-3">
          <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">SKYCOIN4444 ACCESS</p>
          <h1 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            {initialMode === "register" ? "Create an account" : "Sign in"}
          </h1>
          <p className="max-w-2xl text-sm text-zinc-300">
            Email is the simpler default for new users. PGP Decrypt-a-Code stays available as an equal option. If this email already belongs to a PGP account, use the PGP tab or add a password in Settings after signing in with PGP. Admin access stays PGP-only. Guests can still browse and play demo games without signing in.
          </p>
          <p className="text-sm">
            <Link href="/arcade" className="text-[#00ff9d] underline" data-testid="login-guest-play">
              Play games without signing in
            </Link>
            {" · "}
            <Link href="/game/blackjack" className="text-[#00ff9d] underline" data-testid="login-guest-blackjack">
              Blackjack
            </Link>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2" data-testid="login-method-tabs">
          <Button
            type="button"
            variant={method === "email" ? "default" : "outline"}
            className="min-h-12"
            onClick={() => setMethod("email")}
            data-testid="login-tab-email"
          >
            Email
          </Button>
          <Button
            type="button"
            variant={method === "pgp" ? "default" : "outline"}
            className="min-h-12"
            onClick={() => setMethod("pgp")}
            data-testid="login-tab-pgp"
          >
            PGP
          </Button>
        </div>
        {method === "email" ? (
          <EmailAuthFlow initialMode={initialMode} />
        ) : (
          <PgpAuthFlow initialMode={initialMode} embedded />
        )}
      </div>
    </div>
  );
}

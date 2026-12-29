import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";

export default function WalletPage() {
  const { isAuthenticated } = useAuth();
  const wallet = trpc.missingAreas.wallet.useQuery(undefined, { enabled: isAuthenticated });

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">WALLET · BETA</p>
        <h1 className="text-3xl font-black">SKY444T testnet overview</h1>
        <p className="text-sm text-white/60">{SKY444T_TOKEN.disclaimer}</p>
        <p className="text-xs text-amber-200">No real-money wallet is connected. No custodial cash wallet is connected. Stripe stays in test mode.</p>
        {!isAuthenticated ? (
          <p className="rounded-2xl border border-white/10 p-4 text-sm text-white/70">
            <Link href="/login" className="text-cyan-300 underline">Sign in</Link> to see your ledger balance, tips, and history.
          </p>
        ) : wallet.isLoading ? (
          <p className="text-sm text-white/50">Loading ledger…</p>
        ) : wallet.isError ? (
          <p className="text-sm text-amber-200">Wallet overview could not load. <button type="button" className="underline" onClick={() => wallet.refetch()}>Retry</button></p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 p-4">
                <p className="text-xs text-white/40">SKY444T balance</p>
                <p className="text-3xl font-black text-amber-200">{wallet.data?.balance ?? 0}</p>
              </div>
              <div className="rounded-2xl border border-white/10 p-4">
                <p className="text-xs text-white/40">Token features</p>
                <p className="text-lg font-semibold">{wallet.data?.rewardsEnabled ? "Sandbox on" : "Gated"}</p>
              </div>
            </div>
            <section className="rounded-3xl border border-white/10 p-4">
              <h2 className="font-semibold">Ledger history</h2>
              {(wallet.data?.ledger ?? []).length === 0 && <p className="mt-2 text-sm text-white/50">No ledger rows yet.</p>}
              <div className="mt-3 space-y-2">
                {(wallet.data?.ledger ?? []).map((row, index) => (
                  <div key={`${row.reason}-${index}`} className="flex justify-between gap-3 text-sm">
                    <span className="text-white/70">{row.reason}{row.ref ? ` · ${row.ref}` : ""}</span>
                    <span className="font-mono text-amber-200">{row.amount}</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-3xl border border-white/10 p-4">
              <h2 className="font-semibold">Tips</h2>
              {(wallet.data?.tips ?? []).length === 0 && <p className="mt-2 text-sm text-white/50">No tips recorded for this account.</p>}
              <div className="mt-3 space-y-2">
                {(wallet.data?.tips ?? []).map((tip) => (
                  <div key={tip.id} className="flex justify-between text-sm">
                    <span>{tip.surface}</span>
                    <span className="font-mono">{tip.amount} SKY444T</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-3xl border border-white/10 p-4">
              <h2 className="font-semibold">Charity wager history</h2>
              {(wallet.data?.wagers ?? []).length === 0 && <p className="mt-2 text-sm text-white/50">No charity wager rounds recorded.</p>}
              <div className="mt-3 space-y-2">
                {(wallet.data?.wagers ?? []).map((wager: any, index: number) => (
                  <div key={`${wager.game}-${index}`} className="flex justify-between text-sm">
                    <span>{wager.game} · {wager.won ? "won" : "settled"}</span>
                    <span className="font-mono">{wager.wager} SKY444T</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/token-store" className="text-cyan-300 underline">Token Store</Link>
          <Link href="/charity" className="text-cyan-300 underline">Charity hub</Link>
        </div>
      </div>
    </div>
  );
}

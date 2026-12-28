import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { GROWTH_DISCLAIMER } from "@shared/growth";

export default function Activity() {
  const { isAuthenticated } = useAuth();
  const inbox = trpc.growthLoop.notifications.useQuery({ limit: 50 }, { enabled: isAuthenticated, refetchInterval: 8000 });
  const markRead = trpc.growthLoop.markRead.useMutation({ onSuccess: () => inbox.refetch() });
  const markAll = trpc.growthLoop.markAllRead.useMutation({ onSuccess: () => inbox.refetch() });
  const pro = trpc.growthLoop.proStatus.useQuery();
  const unlockSky = trpc.growthLoop.unlockProSky444t.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Pro Member unlocked with SKY444T sandbox credits.");
      pro.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const unlockStripe = trpc.growthLoop.unlockProStripe.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else if (result.url) window.location.assign(result.url);
    },
    onError: (error) => toast.error(error.message),
  });
  const confirmStripe = trpc.growthLoop.confirmProStripeTest.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Stripe test checkout confirmed. Pro Member is active.");
      pro.refetch();
    },
  });
  const store = trpc.dropship.tokenStore.useQuery();
  const hope = trpc.dropship.aiCredits.useQuery(undefined, { enabled: isAuthenticated });
  const buyHope = trpc.dropship.topUpAi.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("HOPE AI credits topped up from SKY444T.");
      hope.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  const stripeTest = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("pro") === "stripe-test";

  return (
    <div className="min-h-screen bg-[#07090d] text-white">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-[#00ff9d]">ACTIVITY</p>
          <h1 className="mt-2 text-4xl font-black">Notification inbox</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">{GROWTH_DISCLAIMER}</p>
        </div>

        <section className="rounded-2xl border border-white/10 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Inbox</h2>
            {isAuthenticated && <Button size="sm" variant="outline" onClick={() => markAll.mutate()}>Mark all read</Button>}
          </div>
          {!isAuthenticated ? (
            <p className="text-sm text-zinc-400"><Link href="/login" className="text-[#00ff9d] underline">Sign in with PGP</Link> to open your notification inbox.</p>
          ) : (
            <div className="space-y-2">
              {(inbox.data?.items ?? []).length === 0 && <p className="text-sm text-zinc-500">No notifications yet.</p>}
              {(inbox.data?.items ?? []).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`block w-full rounded-xl border px-3 py-3 text-left ${item.readAt ? "border-white/5 text-zinc-400" : "border-[#f59e0b]/30"}`}
                  onClick={() => markRead.mutate({ id: item.id })}
                >
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-zinc-400">{item.body}</p>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#f59e0b]/20 p-4">
          <h2 className="font-semibold">Pro Member</h2>
          <p className="mt-1 text-sm text-zinc-400">Verified badge, custom handle flair, priority /boards highlighting, and a bonus daily streak shield.</p>
          <p className="mt-2 font-mono text-xs text-[#00ff9d]">
            {pro.data?.priceSky444t ?? 44} SKY444T · modeled {pro.data?.priceCents ? `$${(pro.data.priceCents / 100).toFixed(2)}` : "$19.36"} utility checkout
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm text-zinc-400">
            {(pro.data?.perks ?? []).map((perk) => <li key={perk}>{perk}</li>)}
          </ul>
          {isAuthenticated && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => unlockSky.mutate({ handleFlair: "PRO" })} disabled={unlockSky.isPending || pro.data?.active}>
                {pro.data?.active ? "Pro active" : "Unlock with SKY444T"}
              </Button>
              <Button variant="outline" onClick={() => unlockStripe.mutate()} disabled={unlockStripe.isPending || pro.data?.active}>
                Stripe test checkout
              </Button>
              {stripeTest && !pro.data?.active && (
                <Button variant="outline" onClick={() => confirmStripe.mutate()}>Confirm sandbox Stripe test</Button>
              )}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="font-semibold">HOPE AI credit packs</h2>
          <p className="mt-1 text-sm text-zinc-400">Closed-loop SKY444T spends from the same packs as <Link href="/token-store" className="text-[#00ff9d] underline">/token-store</Link>. Referrers can earn a 5% affiliate commission recorded in the economy ledger.</p>
          <p className="mt-2 font-mono text-xs text-[#00ff9d]">Balance: {hope.data?.balanceUsd != null ? `$${hope.data.balanceUsd}` : "sign in to view"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(store.data?.aiPacks ?? []).map((pack) => (
              <Button
                key={pack.id}
                size="sm"
                variant="outline"
                disabled={!isAuthenticated || buyHope.isPending}
                onClick={() => buyHope.mutate({ packId: pack.id })}
              >
                {pack.label} · {pack.sky444tCost} SKY444T
              </Button>
            ))}
          </div>
          {!isAuthenticated && <p className="mt-2 text-xs text-zinc-500">Sign in with PGP to buy HOPE AI credit packs.</p>}
        </section>
      </div>
    </div>
  );
}

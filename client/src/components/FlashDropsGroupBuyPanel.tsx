import { useEffect, useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { formatCountdown } from "@shared/sprint83-flash-drops";
import { sky444tShopPrice } from "@shared/sky444t-treasury";

export function FlashDropsGroupBuyPanel() {
  const { isAuthenticated } = useAuth();
  const catalog = trpc.sprint83.catalog.useQuery(undefined, { refetchInterval: 8000 });
  const utils = trpc.useUtils();
  const [now, setNow] = useState(Date.now());
  const checkoutDrop = trpc.sprint83.checkoutFlashDrop.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.message);
        if (result.checkoutUrl) window.location.href = result.checkoutUrl;
        utils.sprint83.catalog.invalidate();
      }
    },
  });
  const join = trpc.sprint83.joinGroupBuy.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.alreadyJoined ? "Already in this group-buy" : "Joined group-buy");
        utils.sprint83.catalog.invalidate();
      }
    },
  });
  const checkoutGroup = trpc.sprint83.checkoutGroupBuy.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.message);
        utils.sprint83.catalog.invalidate();
      }
    },
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const invite = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("group");
  }, []);

  const drops = catalog.data?.flash.drops ?? [];
  const groups = catalog.data?.groups.groups ?? [];
  const sandbox = catalog.data?.flash.financialSandboxEnabled ?? false;

  return (
    <section className="space-y-4" data-testid="flash-drops-group-buys" aria-labelledby="flash-drops-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] tracking-[0.25em] text-amber-200">LIMITED WINDOWS</p>
          <h2 id="flash-drops-heading" className="text-2xl font-black">Flash Drops & Group Buys</h2>
        </div>
        <p className="max-w-xl text-xs text-zinc-400">{catalog.data?.disclaimer}</p>
      </div>

      {invite && (
        <p className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-3 text-sm text-cyan-100">
          Invite code <span className="font-mono">{invite}</span> is ready. Join the matching group-buy to help unlock the next discount tier.
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {drops.map((drop) => {
          const remaining = Math.max(0, new Date(drop.endsAt).getTime() - now);
          return (
            <article key={drop.id} className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4" data-testid={`flash-drop-${drop.slug}`}>
              <div className="flex items-center justify-between gap-2">
                <Badge className="border-amber-400/40 bg-amber-400/10 text-amber-100">{drop.stockRemaining} left</Badge>
                <span className="font-mono text-sm text-amber-200" data-testid={`flash-countdown-${drop.slug}`}>{formatCountdown(remaining)}</span>
              </div>
              <h3 className="mt-2 font-semibold">{drop.title}</h3>
              <p className="mt-1 text-xs text-zinc-400">{drop.blurb}</p>
              <p className="mt-2 font-mono text-xs text-cyan-200">{drop.sky444tPrice} SKY444T · ${(drop.priceCents / 100).toFixed(2)} modeled</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  data-hawking-target={`flash-sky-${drop.id}`}
                  disabled={!drop.live || checkoutDrop.isPending}
                  onClick={() => {
                    if (!isAuthenticated) { window.location.href = "/login"; return; }
                    checkoutDrop.mutate({ dropId: drop.id, paymentMethod: "sky444t" });
                  }}
                >
                  {sandbox ? "1-tap SKY444T" : "SKY444T fail-closed"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-hawking-target={`flash-stripe-${drop.id}`}
                  disabled={!drop.live || checkoutDrop.isPending}
                  onClick={() => {
                    if (!isAuthenticated) { window.location.href = "/login"; return; }
                    checkoutDrop.mutate({ dropId: drop.id, paymentMethod: "stripe", origin: window.location.origin });
                  }}
                >
                  Stripe test
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {groups.map((group) => (
          <article key={group.id} className="rounded-2xl border border-cyan-400/20 bg-[#0b1016] p-4" data-testid={`group-buy-${group.inviteCode}`}>
            <p className="font-mono text-[10px] text-cyan-300">{group.buyerCount} {group.buyerCount === 1 ? "buyer" : "buyers"} · {group.quote?.tier.label}</p>
            <h3 className="mt-1 font-semibold">{group.title}</h3>
            <p className="mt-1 font-mono text-xs text-zinc-400">
              {group.quote ? `${group.quote.payableSky444t} SKY444T now · list ${group.quote.listSky444t}` : `${sky444tShopPrice(1000)} SKY444T`}
            </p>
            {group.quote?.nextTier && (
              <p className="mt-1 text-xs text-amber-200">{group.quote.buyersNeededForNext} more to unlock {group.quote.nextTier.label}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                data-hawking-target={`group-join-${group.id}`}
                disabled={join.isPending}
                onClick={() => {
                  if (!isAuthenticated) { window.location.href = "/login"; return; }
                  join.mutate({ groupBuyId: group.id });
                }}
              >
                {group.joined ? "Joined" : "Join group-buy"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                data-hawking-target={`group-share-${group.id}`}
                onClick={async () => {
                  const url = `${window.location.origin}${group.sharePath}`;
                  try {
                    await navigator.clipboard.writeText(url);
                    toast.success("Share link copied — recruit friends to drop the price");
                  } catch {
                    toast.message(url);
                  }
                }}
              >
                Share to Unlock Discount
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!group.joined || checkoutGroup.isPending}
                onClick={() => checkoutGroup.mutate({ groupBuyId: group.id })}
              >
                {sandbox ? "Checkout tier price" : "Checkout fail-closed"}
              </Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

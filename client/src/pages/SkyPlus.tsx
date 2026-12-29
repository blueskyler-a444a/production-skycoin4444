import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { SKY_PLUS_COPY, SKY_PLUS_FEATURES } from "@shared/sky-plus";
import { toast } from "sonner";

export default function SkyPlus() {
  const { user } = useAuth();
  const config = trpc.sprint105.plusConfig.useQuery();
  const status = trpc.sprint105.plusStatus.useQuery(undefined, { enabled: Boolean(user) });
  const checkout = trpc.sprint105.plusCheckout.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else if (result.url) window.location.assign(result.url);
    },
  });
  const cancel = trpc.sprint105.plusCancel.useMutation({
    onSuccess: (result) => {
      toast.success(result.message);
      status.refetch();
    },
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white" data-testid="sky-plus-page">
      <div className="mx-auto max-w-xl space-y-4">
        <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">SKY PLUS</p>
        <h1 className="text-3xl font-black">{SKY_PLUS_COPY.title}</h1>
        <p className="text-2xl font-semibold text-cyan-200">{SKY_PLUS_COPY.priceLabel}</p>
        <p className="text-sm text-white/60">{SKY_PLUS_COPY.cancel}</p>
        <p className="text-sm text-white/60">{SKY_PLUS_COPY.freeStaysFree}</p>
        <ul className="space-y-2 text-sm">
          {SKY_PLUS_FEATURES.map((feature) => <li key={feature} className="rounded-xl border border-white/10 p-3">{feature}</li>)}
        </ul>
        <p className="text-xs text-amber-200">
          Stripe {config.data?.stripeTestReady ? "TEST mode is ready" : "TEST checkout is fail-closed until a test key is configured"}.
          Live keys are blocked. Financial cash-out stays gated.
        </p>
        {!user && <Link href="/login" className="inline-flex text-cyan-300 underline">Sign in to subscribe</Link>}
        {user && !status.data?.active && (
          <Button onClick={() => checkout.mutate()} disabled={!config.data?.stripeTestReady || checkout.isPending}>
            Start Sky Plus (TEST)
          </Button>
        )}
        {user && status.data?.active && (
          <div className="space-y-2">
            <p className="text-sm text-emerald-300">Sky Plus is active on this account.</p>
            <Button variant="outline" onClick={() => cancel.mutate()}>Cancel anytime</Button>
          </div>
        )}
      </div>
    </div>
  );
}

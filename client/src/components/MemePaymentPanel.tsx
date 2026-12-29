import { useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { MemeCoinDisclaimer } from "@/components/MemeCoinDisclaimer";

export function MemePaymentPanel({ publicId }: { publicId: string }) {
  const payment = trpc.memeCoins.payment.useQuery({ publicId }, { refetchInterval: 8000 });
  const refresh = trpc.memeCoins.refreshPayment.useMutation({ onSuccess: () => payment.refetch() });
  const data = payment.data;

  useEffect(() => {
    if (!publicId) return;
    refresh.mutate({ publicId });
  }, [publicId]);

  if (!data) return <p className="text-sm text-zinc-400">Loading locked quote…</p>;
  return (
    <div className="space-y-3 rounded-2xl border border-amber-300/20 bg-black/40 p-4" data-testid="meme-payment-panel">
      <p className="font-mono text-xs text-amber-200">Locked for 15 minutes · {data.status}</p>
      <p className="font-mono text-lg">{data.quotedAmount} {data.coin.toUpperCase()}</p>
      <p className="break-all font-mono text-xs text-zinc-300">{data.receiveAddress}</p>
      <div className="mx-auto w-[196px] rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: data.qrSvg }} />
      <p className="text-xs text-zinc-400">Send the exact amount. Confirmations {data.confirmations}/{data.requiredConfirmations}. Quote expires {new Date(data.expiresAt).toLocaleTimeString()}.</p>
      {data.status === "underpaid" ? <p className="text-sm text-amber-200">This payment is under the locked quote. Admin will review it before fulfillment.</p> : null}
      {data.status === "overpaid" ? <p className="text-sm text-emerald-200">This payment is over the locked quote. The order can proceed and admin can review the extra.</p> : null}
      {data.status === "expired" ? <p className="text-sm text-rose-200">This quote expired. Start a new checkout if you still want to pay.</p> : null}
      {data.status === "paid" ? <p className="text-sm text-emerald-200">On-chain payment confirmed. The order is in the admin queue.</p> : null}
      <MemeCoinDisclaimer compact />
    </div>
  );
}

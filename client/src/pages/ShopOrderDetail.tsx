import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { formatUsd } from "@shared/super-shop-catalog";
import { SHOP_GUEST_ORDER_TOKENS_KEY } from "@shared/shop-checkout";
import { Button } from "@/components/ui/button";
import { useState } from "react";

function DisputeForm({ orderId, email, token }: { orderId: number; email: string; token?: string }) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const dispute = trpc.shopCheckout.requestDispute.useMutation({
    onSuccess: (result) => setMessage(result.success ? "Refund or dispute request received." : result.message),
    onError: () => setMessage("The request could not be submitted. Try again."),
  });
  return (
    <form className="space-y-2 rounded-2xl border border-white/10 p-4" onSubmit={(event) => { event.preventDefault(); if (reason.trim().length >= 8) dispute.mutate({ orderId, email, reason: reason.trim(), token }); }}>
      <h2 className="font-semibold">Request a refund or dispute</h2>
      <textarea value={reason} onChange={(event) => setReason(event.target.value)} className="min-h-24 w-full rounded-md border border-white/10 bg-black/40 p-2 text-sm" placeholder="What went wrong?" aria-label="Refund or dispute reason" />
      {reason.length > 0 && reason.trim().length < 8 && <p role="status" className="text-xs text-amber-200">Describe the issue in at least 8 characters.</p>}
      <Button type="submit" size="sm" disabled={dispute.isPending || reason.trim().length < 8}>{dispute.isPending ? "Submitting…" : "Submit request"}</Button>
      {dispute.isPending && <p role="status" className="text-xs text-zinc-500">Submitting your request…</p>}
      {message ? <p role={message.includes("could not") ? "alert" : "status"} className="text-xs text-cyan-300">{message}</p> : null}
    </form>
  );
}

const STEPS = ["pending", "ordered_from_supplier", "shipped", "delivered"] as const;

export default function ShopOrderDetail() {
  const [, params] = useRoute("/orders/:id");
  const orderId = Number(params?.id ?? 0);
  const search = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const stored = typeof window !== "undefined" ? JSON.parse(localStorage.getItem(SHOP_GUEST_ORDER_TOKENS_KEY) || "{}") : {};
  const token = search.get("token") || stored[String(orderId)] || undefined;
  const order = trpc.shopCheckout.order.useQuery({ orderId, token }, { enabled: orderId > 0 });

  if (order.isLoading) return <div className="cyber-shell min-h-screen p-6 text-zinc-400">Loading order…</div>;
  if (order.isError) return (
    <div role="alert" className="cyber-shell min-h-screen p-6 text-amber-200">
      Order status could not load.
      <button type="button" className="ml-2 text-cyan-300 underline" onClick={() => order.refetch()}>Retry</button>
    </div>
  );
  if (!order.data) {
    return (
      <div className="cyber-shell min-h-screen p-6 text-zinc-200">
        Order not found or the guest link expired. <Link href="/orders" className="text-cyan-300 underline">Order history</Link>
      </div>
    );
  }

  const data = order.data;
  const current = data.fulfillmentStatus === "ordered" ? "ordered_from_supplier" : data.fulfillmentStatus;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-6 text-zinc-100">
      <div className="container mx-auto max-w-3xl space-y-4">
        <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">ORDER STATUS</p>
        <h1 className="text-3xl font-black">Order #{data.id}</h1>
        <p className="text-sm text-zinc-400">Payment {data.paymentStatus} · {data.paymentMethod}. Confirmation and status emails go to {data.buyerEmail}.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step} className={`rounded-xl border p-3 text-xs ${current === step || (step === "pending" && data.paymentStatus === "paid") ? "border-cyan-400 bg-cyan-400/10" : "border-white/10 text-zinc-500"}`}>
              {step.replaceAll("_", " ")}
            </div>
          ))}
        </div>
        {data.trackingNumber && <p className="rounded-xl border border-white/10 p-3 font-mono text-sm">Tracking {data.trackingNumber}</p>}
        <div className="rounded-2xl border border-white/10 bg-[#0b1016] p-4">
          {data.items.map((item) => (
            <div key={`${item.sku}-${item.variant ?? ""}`} className="flex justify-between py-2 text-sm">
              <span>{item.title}{item.variant ? ` · ${item.variant}` : ""} × {item.quantity}</span>
              <span className="font-mono">{formatUsd(item.retailPriceCents * item.quantity)}</span>
            </div>
          ))}
          <div className="mt-3 space-y-1 border-t border-white/10 pt-3 font-mono text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatUsd(data.retailTotalCents)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{formatUsd(data.shippingCents)}</span></div>
            <div className="flex justify-between"><span>Tax estimate</span><span>{formatUsd(data.taxCents)}</span></div>
            <div className="flex justify-between text-cyan-300"><span>Total</span><span>{formatUsd(data.grandTotalCents)}</span></div>
          </div>
        </div>
        <p className="text-xs text-zinc-500">Ships to {data.shipping.name}, {data.shipping.city}. <Link href="/shop/returns" className="text-cyan-300 underline">Returns policy</Link></p>
        <DisputeForm orderId={data.id} email={data.buyerEmail ?? ""} token={token} />
      </div>
    </div>
  );
}

import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@shared/super-shop-catalog";
import { Input } from "@/components/ui/input";
import { useState } from "react";

function TrackOrderForm() {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [lookup, setLookup] = useState<{ orderId: number; email: string } | null>(null);
  const tracked = trpc.shopCheckout.track.useQuery(lookup ?? { orderId: 1, email: "none@example.com" }, { enabled: Boolean(lookup) });
  const canTrack = Number.isInteger(Number(orderId)) && Number(orderId) > 0 && email.includes("@");
  return (
    <form className="space-y-2 rounded-2xl border border-white/10 p-4" onSubmit={(event) => { event.preventDefault(); if (canTrack) setLookup({ orderId: Number(orderId), email }); }}>
      <h2 className="font-semibold">Track an order</h2>
      <Input type="number" min={1} value={orderId} onChange={(event) => setOrderId(event.target.value)} placeholder="Order number" aria-label="Order number" />
      <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Order email" aria-label="Order email" />
      <Button type="submit" size="sm" disabled={!canTrack || tracked.isFetching}>Track</Button>
      {!canTrack && (orderId || email) ? <p role="status" className="text-xs text-amber-200">Enter a valid order number and email.</p> : null}
      {lookup && tracked.isFetching && <p role="status" className="text-sm text-zinc-500">Checking order status…</p>}
      {lookup && tracked.isError && (
        <p role="alert" className="text-sm text-amber-200">Order status could not load. <button type="button" className="underline" onClick={() => tracked.refetch()}>Retry</button></p>
      )}
      {lookup && tracked.data ? <p className="text-sm text-cyan-300">Order #{tracked.data.id}: {tracked.data.fulfillmentStatus}{tracked.data.trackingNumber ? ` · ${tracked.data.trackingNumber}` : ""}</p> : null}
      {lookup && tracked.isFetched && !tracked.data ? <p className="text-sm text-zinc-400">No matching order for that email.</p> : null}
    </form>
  );
}

export default function ShopOrders() {
  const { isAuthenticated } = useAuth();
  const orders = trpc.shopCheckout.myOrders.useQuery(undefined, { enabled: isAuthenticated });

  if (!isAuthenticated) {
    return (
      <div className="cyber-shell flex min-h-screen items-center justify-center px-4 text-center text-zinc-100">
        <div>
          <h1 className="text-2xl font-bold">Sign in to see order history</h1>
          <p className="mt-2 text-sm text-zinc-400">Guest orders stay available from the confirmation email link.</p>
          <Link href="/login"><Button className="mt-4">Sign in</Button></Link>
          <div className="mt-6 text-left"><TrackOrderForm /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-6 text-zinc-100">
      <div className="container mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-black">Order history</h1>
        <TrackOrderForm />
        {orders.isLoading && <p role="status" className="text-sm text-zinc-500">Loading order history…</p>}
        {orders.isError && (
          <p role="alert" className="rounded-xl border border-amber-400/30 p-3 text-sm text-amber-200">
            Order history could not load.
            <button type="button" className="ml-2 underline" onClick={() => orders.refetch()}>Retry</button>
          </p>
        )}
        {!orders.isLoading && !orders.isError && (orders.data ?? []).length === 0 ? <p className="text-sm text-zinc-500">No Super Shop orders yet.</p> : orders.data?.map((order) => (
          <Link key={order.id} href={`/orders/${order.id}`} className="block rounded-2xl border border-white/10 bg-[#0b1016] p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-semibold">Order #{order.id}</span>
              <span className="font-mono text-xs text-cyan-300">{order.paymentStatus} · {order.fulfillmentStatus}</span>
            </div>
            <p className="mt-1 text-sm text-zinc-400">{order.items.map((item) => item.title).join(", ")}</p>
            <p className="mt-2 font-mono text-sm">{formatUsd(order.grandTotalCents)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

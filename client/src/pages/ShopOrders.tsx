import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@shared/super-shop-catalog";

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
        </div>
      </div>
    );
  }

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-6 text-zinc-100">
      <div className="container mx-auto max-w-3xl space-y-4">
        <h1 className="text-3xl font-black">Order history</h1>
        {(orders.data ?? []).length === 0 ? <p className="text-sm text-zinc-500">No Super Shop orders yet.</p> : orders.data?.map((order) => (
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

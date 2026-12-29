import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getShopImport } from "@shared/dhgate-shop-imports";

const STATUSES = ["pending", "ordered", "shipped", "delivered", "refunded"] as const;
const LABELS: Record<(typeof STATUSES)[number], string> = {
  pending: "new",
  ordered: "ordered from supplier",
  shipped: "shipped with tracking",
  delivered: "delivered",
  refunded: "refunded",
};

export function AdminOrdersQueue() {
  const queue = trpc.dropship.adminQueue.useQuery();
  const commission = trpc.shopCheckout.adminCommission.useQuery();
  const disputes = trpc.shopCheckout.adminDisputes.useQuery();
  const update = trpc.dropship.updateFulfillment.useMutation({ onSuccess: () => queue.refetch() });
  const verify = trpc.dropship.verifyCrypto.useMutation({ onSuccess: () => queue.refetch() });
  const [tracking, setTracking] = useState<Record<number, string>>({});
  const orders = queue.data?.orders ?? [];
  const newCount = orders.filter((order: any) => order.fulfillmentStatus === "pending").length;

  function exportCsv() {
    const rows = [
      ["id", "buyer", "email", "items", "qty", "variant", "shipping", "amount", "method", "payment", "fulfillment", "supplier", "source", "cost", "sale", "profit"],
      ...orders.map((order: any) => [
        order.id,
        order.buyerHandle,
        order.buyerEmail ?? "",
        (order.items ?? []).map((item: any) => item.title).join(" | "),
        (order.items ?? []).map((item: any) => item.quantity).join(" | "),
        (order.items ?? []).map((item: any) => item.variant ?? "").join(" | "),
        `${order.shipping?.name ?? ""} ${order.shipping?.line1 ?? ""} ${order.shipping?.city ?? ""}`,
        ((order.retailTotalCents ?? 0) / 100).toFixed(2),
        order.paymentMethod,
        order.paymentStatus,
        order.fulfillmentStatus,
        (order.items ?? []).map((item: any) => item.supplierStore ?? "").join(" | "),
        (order.items ?? []).map((item: any) => item.supplierUrl ?? "").join(" | "),
        ((order.supplierCostCents ?? 0) / 100).toFixed(2),
        ((order.retailTotalCents ?? 0) / 100).toFixed(2),
        ((order.profitMarginCents ?? 0) / 100).toFixed(2),
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "super-shop-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="cyber-card space-y-3 p-5" data-testid="admin-orders-queue">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-sm text-[#00ff9d]">Orders / Fulfillment queue</h2>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-400/15 px-2 py-0.5 font-mono text-xs text-amber-200">{newCount} new</span>
          <Button size="sm" variant="outline" onClick={exportCsv}>Export CSV</Button>
        </div>
      </div>
      <p className="text-xs text-zinc-400">Every Super Shop sale lands here: Stripe TEST, crypto, SKY444T, Originals, bundles, and DHgate imports. Admin stays PGP-only.</p>
      {commission.data ? <p className="font-mono text-xs text-zinc-300">Commission calculation only: admin {commission.data.commissionPercent}% (${(commission.data.platformCommissionCents / 100).toFixed(2)}) · supplier {commission.data.supplierPercent}% (${(commission.data.supplierShareCents / 100).toFixed(2)}). Not a payout.</p> : null}
      {(commission.data?.suppliers ?? []).slice(0, 8).map((supplier) => (
        <p key={supplier.storeId} className="text-xs text-zinc-500">{supplier.storeName} · id {supplier.storeId} · {supplier.feedbackPercent ?? "—"}% feedback · {supplier.productCount} listings</p>
      ))}
      {(disputes.data ?? []).map((dispute) => (
        <p key={dispute.id} className="text-xs text-amber-200">Dispute #{dispute.id} · order {dispute.orderId} · {dispute.status} · {dispute.reason}</p>
      ))}
      {orders.length === 0 && <p className="text-sm text-zinc-400">No orders yet.</p>}
      {orders.map((order: any) => (
        <article key={order.id} className="rounded-xl border border-white/10 p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span>#{order.id} · {order.buyerHandle}{order.buyerEmail ? ` · ${order.buyerEmail}` : ""}</span>
            <span className="font-mono">{order.paymentMethod} · {order.paymentStatus} · {order.fulfillmentStatus === "pending" ? "new" : order.fulfillmentStatus}</span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">{order.shipping?.name}, {order.shipping?.line1}, {order.shipping?.city}, {order.shipping?.region} {order.shipping?.postal}, {order.shipping?.country}</p>
          {(order.items ?? []).map((item: any) => (
            <div key={`${item.sku}-${item.variant ?? ""}`} className="mt-2 rounded-lg border border-white/5 p-2 text-xs">
              <p>{item.title} · qty {item.quantity}{item.variant ? ` · ${item.variant}` : ""}</p>
              <p className="font-mono text-zinc-400">sale ${((item.retailPriceCents ?? 0) / 100).toFixed(2)} · supplier ${((item.supplierCostCents ?? 0) / 100).toFixed(2)}</p>
              {getShopImport(item.sku) && <p>Store {getShopImport(item.sku)?.supplierStore}{getShopImport(item.sku)?.supplierUnit ? ` · ${getShopImport(item.sku)?.supplierUnit}` : ""}</p>}
              {(item.supplierUrl || getShopImport(item.sku)?.supplierUrl) && <a href={item.supplierUrl || getShopImport(item.sku)?.supplierUrl} target="_blank" rel="noreferrer" className="text-cyan-300 underline">Open on DHgate</a>}
            </div>
          ))}
          <p className="mt-2 font-mono text-xs">paid ${(((order.retailTotalCents ?? 0) + (order.shippingCents ?? 0) + (order.taxCents ?? 0)) / 100).toFixed(2)} · cost ${((order.supplierCostCents ?? 0) / 100).toFixed(2)} · profit ${((order.profitMarginCents ?? 0) / 100).toFixed(2)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <select className="border border-white/10 bg-black/50 px-2 py-1 font-mono text-xs" value={order.fulfillmentStatus === "ordered_from_supplier" ? "ordered" : order.fulfillmentStatus} onChange={(event) => update.mutate({ orderId: order.id, status: event.target.value as typeof STATUSES[number], trackingNumber: tracking[order.id] ?? order.trackingNumber ?? "" })}>
              {STATUSES.map((status) => <option key={status} value={status}>{LABELS[status]}</option>)}
            </select>
            <Input value={tracking[order.id] ?? order.trackingNumber ?? ""} onChange={(event) => setTracking({ ...tracking, [order.id]: event.target.value })} placeholder="Tracking" className="w-36 bg-black/50 font-mono" />
            {order.paymentStatus === "awaiting_tx_verification" && (
              <>
                <Button size="sm" onClick={() => verify.mutate({ orderId: order.id, approved: true })}>Verify tx</Button>
                <Button size="sm" variant="outline" onClick={() => verify.mutate({ orderId: order.id, approved: false })}>Reject tx</Button>
              </>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}

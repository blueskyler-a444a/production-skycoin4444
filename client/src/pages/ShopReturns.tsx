import { Link } from "wouter";
import { SHOP_RETURNS_POLICY } from "@shared/shop-checkout";

export default function ShopReturns() {
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-8 text-zinc-100">
      <div className="container mx-auto max-w-2xl space-y-4">
        <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">SUPER SHOP</p>
        <h1 className="text-3xl font-black">{SHOP_RETURNS_POLICY.title}</h1>
        <p className="text-sm leading-6 text-zinc-400">{SHOP_RETURNS_POLICY.summary}</p>
        <p className="text-sm text-zinc-400">Refunds follow the original payment method. Stripe refunds stay in TEST mode. SKY444T returns restore $0-value Sepolia utility credits, not cash.</p>
        <Link href="/shop" className="text-cyan-300 underline">Back to Super Shop</Link>
      </div>
    </div>
  );
}

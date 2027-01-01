/**
 * One shop front door for Skycoin4444.
 *
 * A single catalog spans marketplace goods, Sky School courses, agent
 * services, HOPE AI plans, charity bundles, and badges/collectibles,
 * with unified search, one cart, and one checkout in simulated/testnet
 * credits. Ecosystem modules (social, identity/ZK, governance, paper
 * trading, agents, economy) remain as rooms behind the shop; the shop
 * is the entry, not a flattening of the ecosystem.
 *
 * Checkout accounting: each line splits into seller share, marketplace
 * fee (treasury/charity/burn via the economy module), and any charity
 * allocation on the item. Entitlements (course access, HOPE plan,
 * badge, agent service credit) are granted on checkout and revoked on
 * refund. No real payments anywhere.
 */
import { EcosystemEconomy } from "./living-ecosystem";
import { searchEcosystem } from "./engagement-plus";

export type ShopCategory = "marketplace" | "course" | "agent-service" | "hope-plan" | "charity-bundle" | "collectible";

export type ShopItem = {
  sku: string;
  category: ShopCategory;
  title: string;
  description: string;
  priceCredits: number;
  seller: string;
  /** Digital entitlement granted on purchase, if any. */
  entitlement?: string;
  /** Limited inventory; undefined = unlimited (digital). */
  stock?: number;
  /** Extra share of price routed to charity pool, 0..1. */
  charityShare?: number;
  tags: string[];
};

export const UNIFIED_CATALOG: ShopItem[] = [
  { sku: "MKT-FIDO2", category: "marketplace", title: "FIDO2 Security Key", description: "Phishing-resistant hardware login key.", priceCredits: 490, seller: "nightwatch-hardware", stock: 42, tags: ["security", "hardware", "passkey"] },
  { sku: "MKT-QUILT", category: "marketplace", title: "Handmade Arkansas Quilt", description: "Local maker, porch pickup in Fayetteville.", priceCredits: 1200, seller: "ozark-maker", stock: 3, charityShare: 0.05, tags: ["local", "handmade"] },
  { sku: "SCH-CHESS-101", category: "course", title: "Chess Foundations", description: "Sky School course: openings, tactics, endgames.", priceCredits: 150, seller: "sky-school", entitlement: "course:chess-101", tags: ["chess", "learning"] },
  { sku: "SCH-AI-BUILDER", category: "course", title: "Build With AI Agents", description: "Sky School course: agent design, tools, safety gates.", priceCredits: 300, seller: "sky-school", entitlement: "course:ai-builder", tags: ["ai", "agents", "learning"] },
  { sku: "AGT-LISTING-REVIEW", category: "agent-service", title: "Marketplace Listing Review", description: "Curator agent reviews and improves one listing.", priceCredits: 40, seller: "marketplace-curator", entitlement: "agent-service:listing-review", tags: ["agent", "marketplace"] },
  { sku: "AGT-STRATEGY-NOTE", category: "agent-service", title: "Paper-Trading Strategy Note", description: "Analyst agent explains your paper strategy and risks.", priceCredits: 60, seller: "paper-trading-analyst", entitlement: "agent-service:strategy-note", tags: ["agent", "paper-trading"] },
  { sku: "HOPE-PLUS", category: "hope-plan", title: "HOPE AI Plus (30 days)", description: "Higher HOPE AI metering allowance and daily briefs.", priceCredits: 200, seller: "hope-ai", entitlement: "hope:plus", tags: ["hope", "ai", "plan"] },
  { sku: "CHR-MEALS-50", category: "charity-bundle", title: "50 Modeled Meals Bundle", description: "Modeled charity bundle with treasury matching.", priceCredits: 100, seller: "charity-pool", charityShare: 1, tags: ["charity", "meals"] },
  { sku: "COL-FOUNDER-BADGE", category: "collectible", title: "Founder Season Badge", description: "Collectible profile badge. Cosmetic only, no pay-to-win.", priceCredits: 75, seller: "skycoin4444", entitlement: "badge:founder-season", stock: 500, tags: ["badge", "collectible"] },
];

export function searchCatalog(query: string, category?: ShopCategory, catalog: ShopItem[] = UNIFIED_CATALOG): ShopItem[] {
  const pool = category ? catalog.filter((i) => i.category === category) : catalog;
  if (!query.trim()) return pool;
  const hits = searchEcosystem(pool.map((i) => ({ id: i.sku, kind: i.category, title: i.title, body: `${i.description} ${i.tags.join(" ")}` })), query);
  const bySku = new Map(pool.map((i) => [i.sku, i]));
  return hits.map((h) => bySku.get(h.id)!).filter(Boolean);
}

export type CartLine = { sku: string; qty: number };
export type OrderLine = CartLine & { title: string; unitPrice: number; lineTotal: number; entitlement?: string };
export type Order = {
  id: string;
  buyer: string;
  lines: OrderLine[];
  total: number;
  fee: number;
  charityRouted: number;
  status: "paid" | "refunded";
  at: number;
};

export class UnifiedShop {
  private stock = new Map<string, number>();
  private entitlements = new Map<string, Set<string>>();
  private orders = new Map<string, Order>();
  private counter = 0;

  constructor(
    private economy: EcosystemEconomy,
    private catalog: ShopItem[] = UNIFIED_CATALOG,
  ) {
    for (const item of catalog) if (item.stock !== undefined) this.stock.set(item.sku, item.stock);
  }

  item(sku: string): ShopItem {
    const item = this.catalog.find((i) => i.sku === sku);
    if (!item) throw new Error(`Unknown SKU ${sku}`);
    return item;
  }

  stockOf(sku: string): number | null {
    return this.stock.has(sku) ? this.stock.get(sku)! : null;
  }

  entitlementsOf(buyer: string): string[] {
    return [...(this.entitlements.get(buyer) ?? [])];
  }

  cartTotal(cart: CartLine[]): number {
    return cart.reduce((sum, line) => sum + this.item(line.sku).priceCredits * line.qty, 0);
  }

  /**
   * One checkout for a mixed cart. Validates stock and balance before
   * moving anything, then settles each line through the economy
   * (seller share + fee split + charity allocation) and grants
   * entitlements. All-or-nothing: failures leave balances untouched.
   */
  checkout(buyer: string, cart: CartLine[]): Order {
    if (!cart.length) throw new Error("Cart is empty.");
    for (const line of cart) {
      if (!Number.isInteger(line.qty) || line.qty <= 0) throw new Error(`Invalid quantity for ${line.sku}`);
      const available = this.stockOf(line.sku);
      if (available !== null && line.qty > available) throw new Error(`Only ${available} left of ${line.sku}.`);
    }
    const total = this.cartTotal(cart);
    if (this.economy.balance(buyer) < total) throw new Error("Insufficient simulated credits for checkout.");

    let fee = 0;
    let charityRouted = 0;
    const lines: OrderLine[] = [];
    for (const line of cart) {
      const item = this.item(line.sku);
      const lineTotal = item.priceCredits * line.qty;
      const charityPart = Math.floor(lineTotal * (item.charityShare ?? 0));
      if (charityPart > 0 && item.seller !== "charity-pool") {
        // Route the charity share first, remainder settles as a sale.
        this.economy.charityPledge(buyer, charityPart);
        charityRouted += charityPart;
      }
      const salePart = lineTotal - (item.seller === "charity-pool" ? 0 : charityPart);
      if (item.seller === "charity-pool") {
        this.economy.charityPledge(buyer, lineTotal);
        charityRouted += lineTotal;
      } else if (salePart > 0) {
        const sale = this.economy.marketplaceSale(buyer, item.seller, salePart);
        fee += sale.fee;
        charityRouted += sale.charity;
      }
      if (this.stock.has(line.sku)) this.stock.set(line.sku, this.stock.get(line.sku)! - line.qty);
      if (item.entitlement) {
        const owned = this.entitlements.get(buyer) ?? new Set<string>();
        owned.add(item.entitlement);
        this.entitlements.set(buyer, owned);
      }
      lines.push({ ...line, title: item.title, unitPrice: item.priceCredits, lineTotal, entitlement: item.entitlement });
    }
    const order: Order = { id: `order-${++this.counter}`, buyer, lines, total, fee, charityRouted, status: "paid", at: Date.now() };
    this.orders.set(order.id, order);
    return order;
  }

  /**
   * Refund in simulated credits: buyer is made whole from treasury,
   * entitlements from the order are revoked, stock is restored.
   * (Fee/charity splits already settled stay settled and auditable.)
   */
  refund(orderId: string): Order {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Unknown order ${orderId}`);
    if (order.status === "refunded") throw new Error("Order already refunded.");
    this.economy.reward(order.buyer, order.total, `refund ${order.id}`);
    const owned = this.entitlements.get(order.buyer);
    for (const line of order.lines) {
      if (line.entitlement) owned?.delete(line.entitlement);
      if (this.stock.has(line.sku)) this.stock.set(line.sku, this.stock.get(line.sku)! + line.qty);
    }
    order.status = "refunded";
    return order;
  }
}

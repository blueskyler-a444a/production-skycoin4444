import { describe, expect, it } from "vitest";
import { EcosystemEconomy } from "./living-ecosystem";
import { searchCatalog, UnifiedShop } from "./unified-shop";

function setup() {
  const economy = new EcosystemEconomy(1_000_000);
  economy.reward("skyler", 10_000, "starter");
  return { economy, shop: new UnifiedShop(economy) };
}

describe("unified shop front door", () => {
  it("one catalog and search span every category", () => {
    expect(searchCatalog("chess").map((i) => i.sku)).toContain("SCH-CHESS-101");
    expect(searchCatalog("", "agent-service")).toHaveLength(2);
    expect(searchCatalog("ai").length).toBeGreaterThan(1);
    expect(new Set(searchCatalog("").map((i) => i.category)).size).toBe(6);
  });

  it("mixed cart checks out once with entitlements and reconciled accounting", () => {
    const { economy, shop } = setup();
    const order = shop.checkout("skyler", [
      { sku: "SCH-CHESS-101", qty: 1 },
      { sku: "HOPE-PLUS", qty: 1 },
      { sku: "CHR-MEALS-50", qty: 2 },
      { sku: "COL-FOUNDER-BADGE", qty: 1 },
      { sku: "MKT-QUILT", qty: 1 },
    ]);
    expect(order.total).toBe(150 + 200 + 200 + 75 + 1200);
    expect(order.fee).toBeGreaterThan(0);
    expect(order.charityRouted).toBeGreaterThanOrEqual(200);
    expect(shop.entitlementsOf("skyler")).toEqual(
      expect.arrayContaining(["course:chess-101", "hope:plus", "badge:founder-season"]),
    );
    expect(shop.stockOf("MKT-QUILT")).toBe(2);
    expect(economy.balance("skyler")).toBe(10_000 - order.total);
    expect(economy.reconcile().ok).toBe(true);
  });

  it("checkout is all-or-nothing on stock and balance", () => {
    const { economy, shop } = setup();
    expect(() => shop.checkout("skyler", [{ sku: "MKT-QUILT", qty: 99 }])).toThrow(/Only 3 left/);
    expect(() => shop.checkout("skyler", [{ sku: "MKT-QUILT", qty: 3 }, { sku: "SCH-AI-BUILDER", qty: 100 }])).toThrow(/Insufficient/);
    expect(economy.balance("skyler")).toBe(10_000);
    expect(shop.stockOf("MKT-QUILT")).toBe(3);
  });

  it("refunds restore credits, stock, and revoke entitlements", () => {
    const { economy, shop } = setup();
    const order = shop.checkout("skyler", [{ sku: "SCH-AI-BUILDER", qty: 1 }, { sku: "MKT-FIDO2", qty: 2 }]);
    const afterBuy = economy.balance("skyler");
    shop.refund(order.id);
    expect(economy.balance("skyler")).toBe(afterBuy + order.total);
    expect(shop.entitlementsOf("skyler")).not.toContain("course:ai-builder");
    expect(shop.stockOf("MKT-FIDO2")).toBe(42);
    expect(() => shop.refund(order.id)).toThrow(/already refunded/);
    expect(economy.reconcile().ok).toBe(true);
  });
});

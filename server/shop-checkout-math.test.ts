import { describe, expect, it } from "vitest";
import { getShopSellable, mergeShopCarts, quoteShopTotals, shopStripeMode } from "@shared/shop-checkout";

describe("shop cart merge", () => {
  it("adds guest quantities onto the signed-in cart and caps each line", () => {
    const merged = mergeShopCarts(
      [
        { sku: "SS-FIDO2-OBSIDIAN", quantity: 2, variant: "M" },
        { sku: "SS-PGP-SMARTCARD", quantity: 1 },
      ],
      [
        { sku: "SS-FIDO2-OBSIDIAN", quantity: 3, variant: "M" },
        { sku: "SS-FIDO2-OBSIDIAN", quantity: 1 },
      ],
    );
    expect(merged).toEqual(expect.arrayContaining([
      { sku: "SS-FIDO2-OBSIDIAN", quantity: 5, variant: "M" },
      { sku: "SS-FIDO2-OBSIDIAN", quantity: 1 },
      { sku: "SS-PGP-SMARTCARD", quantity: 1 },
    ]));
    const capped = mergeShopCarts([{ sku: "SS-FIDO2-OBSIDIAN", quantity: 8, variant: "L" }], [{ sku: "SS-FIDO2-OBSIDIAN", quantity: 8, variant: "L" }]);
    expect(capped[0]?.quantity).toBe(10);
  });
});

describe("shop checkout totals", () => {
  it("adds US shipping and a state tax estimate using the current catalog price", () => {
    const sku = "SS-FIDO2-OBSIDIAN";
    const product = getShopSellable(sku);
    expect(product).toBeTruthy();
    const quote = quoteShopTotals([{ sku, quantity: 1 }], { country: "US", region: "TX" });
    expect(quote.subtotalCents).toBe(product!.retailPriceCents);
    expect(quote.shippingCents).toBe(444);
    expect(quote.taxCents).toBe(Math.round((product!.retailPriceCents + 444) * 625 / 10_000));
    expect(quote.totalCents).toBe(quote.subtotalCents + quote.shippingCents + quote.taxCents);
    expect(quote.sky444tAmount).toBeGreaterThan(0);
  });

  it("waives US shipping at the free-shipping threshold and skips tax for digital goods", () => {
    const physicalSku = "SS-FIDO2-OBSIDIAN";
    expect(getShopSellable(physicalSku)).toBeTruthy();
    const physical = quoteShopTotals([{ sku: physicalSku, quantity: 2 }], { country: "US", region: "OR" });
    expect(physical.subtotalCents).toBeGreaterThanOrEqual(5000);
    expect(physical.shippingCents).toBe(0);
    expect(physical.taxCents).toBe(0);
    const digitalSku = "SS-MANUAL-HARDENING";
    expect(getShopSellable(digitalSku)?.digital).toBe(true);
    const digital = quoteShopTotals([{ sku: digitalSku, quantity: 1 }], { country: "US", region: "CA" });
    expect(digital.shippingCents).toBe(0);
    expect(digital.shippingLabel).toMatch(/Digital delivery/);
  });
});

describe("stripe test-mode guard", () => {
  it("accepts only test secrets and blocks live keys", () => {
    expect(shopStripeMode("sk_test_123")).toBe("test");
    expect(shopStripeMode("sk_live_123")).toBe("blocked-live");
    expect(shopStripeMode("")).toBe("missing");
  });
});

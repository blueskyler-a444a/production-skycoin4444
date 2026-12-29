import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { peekCapturedEmail, resetCapturedEmail } from "./email-provider";
import {
  checkoutShopCart,
  handleShopStripeEvent,
  mergeGuestCartIntoAccount,
  notifyShopFulfillmentChange,
  quoteCart,
  resetShopCheckoutMemoryForTests,
} from "./shop-checkout-store";
import { mergeShopCarts, quoteShopTotals } from "@shared/shop-checkout";

const shipping = {
  name: "Guest Buyer",
  line1: "1 Market Street",
  city: "Austin",
  region: "TX",
  postal: "78701",
  country: "US",
};

beforeEach(async () => {
  resetCapturedEmail();
  await resetShopCheckoutMemoryForTests();
});

afterEach(async () => {
  resetCapturedEmail();
  await resetShopCheckoutMemoryForTests();
});

describe("sprint 94 cart merge and totals", () => {
  it("merges a guest cart into the signed-in cart", async () => {
    const merged = await mergeGuestCartIntoAccount(94001, [{ sku: "DS-SHIRT-TEE", quantity: 2, variant: "M" }]);
    expect(merged).toEqual([{ sku: "DS-SHIRT-TEE", quantity: 2, variant: "M" }]);
    const again = await mergeGuestCartIntoAccount(94001, [{ sku: "DS-SHIRT-TEE", quantity: 1, variant: "M" }]);
    expect(again[0]?.quantity).toBe(3);
    expect(mergeShopCarts([{ sku: "DS-BAG-DAY", quantity: 1 }], again).map((line) => line.sku)).toEqual(["DS-SHIRT-TEE", "DS-BAG-DAY"]);
  });

  it("quotes shipping and tax for a cart", async () => {
    const quoted = await quoteCart([{ sku: "SS-FIDO2-OBSIDIAN", quantity: 1 }], { country: "US", region: "TX" });
    const expected = quoteShopTotals([{ sku: "SS-FIDO2-OBSIDIAN", quantity: 1 }], { country: "US", region: "TX" });
    expect(quoted.totals.totalCents).toBe(expected.totalCents);
    expect(quoted.totals.shippingCents).toBe(444);
  });
});

describe("sprint 94 webhook idempotency and status emails", () => {
  it("marks a Stripe TEST session paid only once", async () => {
    process.env.EMAIL_TEST_CAPTURE = "1";
    const created = await checkoutShopCart({
      userId: null,
      buyerHandle: "guest",
      buyerEmail: "guest-shop@example.com",
      lines: [{ sku: "SS-FIDO2-OBSIDIAN", quantity: 1 }],
      shipping,
      paymentMethod: "crypto",
      cryptoToken: "USDC",
      cryptoTxHash: "0x" + "11".repeat(32),
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    const event = {
      id: "evt_shop_once",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", metadata: { kind: "shop", orderId: String(created.orderId) } } },
    };
    const first = await handleShopStripeEvent(event);
    const second = await handleShopStripeEvent(event);
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
  });

  it("emails the buyer when admin changes fulfillment status", async () => {
    process.env.EMAIL_TEST_CAPTURE = "1";
    resetCapturedEmail();
    const created = await checkoutShopCart({
      userId: null,
      buyerHandle: "mail-guest",
      buyerEmail: "status-shop@example.com",
      lines: [{ sku: "SS-FIDO2-OBSIDIAN", quantity: 1 }],
      shipping,
      paymentMethod: "crypto",
      cryptoToken: "USDC",
      cryptoTxHash: "0x" + "22".repeat(32),
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    resetCapturedEmail();
    const updated = await notifyShopFulfillmentChange(created.orderId, "shipped", "1ZTESTTRACK");
    expect(updated.success).toBe(true);
    const mail = peekCapturedEmail();
    expect(mail.some((item) => item.to === "status-shop@example.com" && /shipped/i.test(item.subject + item.text))).toBe(true);
  });
});

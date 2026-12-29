import { afterEach, describe, expect, it } from "vitest";
import { classifyMemePayment } from "@shared/meme-coin-payments";
import { dogeReceiveAddress, memeReceiveConfigured, trumpSolReceiveAddress } from "./wallets/addresses";
import {
  applyObservedPaymentForTest,
  createMemePayment,
  memePaymentOptions,
  resetMemeCoinMemory,
} from "./meme-coin-store";
import { resetMemePriceCache, setMemePriceFetch } from "./meme-coin-prices";
import { checkoutShopCart, resetShopCheckoutMemoryForTests } from "./shop-checkout-store";

const DOGE = "D8vFz4p1L37jdg47HXKtSHA5uYLYxbGgPD";
const SOL = "6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN";

describe("meme payment state machine", () => {
  const expiresAt = 10_000;

  it("marks an exact confirmed payment as paid", () => {
    expect(classifyMemePayment({
      quotedAmount: 10,
      receivedAmount: 10,
      confirmations: 6,
      requiredConfirmations: 6,
      expiresAt,
      now: 9_000,
    })).toBe("paid");
  });

  it("marks a short payment as underpaid", () => {
    expect(classifyMemePayment({
      quotedAmount: 10,
      receivedAmount: 9,
      confirmations: 6,
      requiredConfirmations: 6,
      expiresAt,
      now: 9_000,
    })).toBe("underpaid");
  });

  it("marks an extra payment as overpaid", () => {
    expect(classifyMemePayment({
      quotedAmount: 10,
      receivedAmount: 11,
      confirmations: 6,
      requiredConfirmations: 6,
      expiresAt,
      now: 9_000,
    })).toBe("overpaid");
  });

  it("marks an unpaid quote as expired after the lock window", () => {
    expect(classifyMemePayment({
      quotedAmount: 10,
      receivedAmount: 0,
      confirmations: 0,
      requiredConfirmations: 6,
      expiresAt,
      now: 10_001,
    })).toBe("expired");
  });
});

describe("meme payment env-missing behavior", () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
    resetMemeCoinMemory();
    resetMemePriceCache();
    setMemePriceFetch(fetch);
  });

  it("hides DOGE and TRUMP when receive addresses are unset", async () => {
    delete process.env.DOGE_RECEIVE_ADDRESS;
    delete process.env.TRUMP_SOL_RECEIVE_ADDRESS;
    expect(dogeReceiveAddress()).toBeNull();
    expect(trumpSolReceiveAddress()).toBeNull();
    expect(memeReceiveConfigured()).toMatchObject({ doge: false, trump: false });
    const options = memePaymentOptions();
    expect(options.doge).toBe(false);
    expect(options.trump).toBe(false);
    expect(options.needsConfig).toEqual({ doge: true, trump: true });
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    const created = await createMemePayment({
      userId: 1,
      coin: "doge",
      usdCents: 500,
      purpose: "shop",
      purposeRef: "cart",
    });
    expect(created.success).toBe(false);
    if (!created.success) expect(created.message).toMatch(/DOGE_RECEIVE_ADDRESS/);
  });

  it("creates a locked quote when the receive address is configured", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    process.env.DOGE_RECEIVE_ADDRESS = DOGE;
    process.env.TRUMP_SOL_RECEIVE_ADDRESS = SOL;
    setMemePriceFetch((async () => ({
      ok: true,
      status: 200,
      json: async () => ([
        { id: "dogecoin", current_price: 0.1, price_change_percentage_24h: 1, sparkline_in_7d: { price: [0.1] } },
        { id: "official-trump", current_price: 5, price_change_percentage_24h: 1, sparkline_in_7d: { price: [5] } },
      ]),
    })) as unknown as typeof fetch);
    const created = await createMemePayment({
      userId: 7,
      coin: "doge",
      usdCents: 1000,
      purpose: "tip",
      purposeRef: "9",
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    expect(created.payment.receiveAddress).toBe(DOGE);
    expect(created.payment.qrSvg).toContain("<svg");
    const paid = applyObservedPaymentForTest(created.payment.publicId, {
      amount: Number(created.payment.quotedAmount),
      confirmations: 6,
      txId: "abc",
    });
    expect(paid?.status).toBe("paid");
  });

  it("hides Super Shop DOGE checkout when the receive address is unset", async () => {
    await resetShopCheckoutMemoryForTests();
    delete process.env.DOGE_RECEIVE_ADDRESS;
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    const created = await checkoutShopCart({
      userId: null,
      buyerHandle: "guest",
      buyerEmail: "doge-guest@example.com",
      lines: [{ sku: "SS-FIDO2-OBSIDIAN", quantity: 1 }],
      shipping: { name: "Guest", line1: "1 Market", city: "Austin", region: "TX", postal: "78701", country: "US" },
      paymentMethod: "crypto",
      cryptoToken: "DOGE",
    });
    expect(created.success).toBe(false);
    if (!created.success) expect(created.message).toMatch(/DOGE_RECEIVE_ADDRESS/);
    await resetShopCheckoutMemoryForTests();
  });
});

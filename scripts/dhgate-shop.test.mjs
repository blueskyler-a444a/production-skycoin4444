import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const shop = readFileSync(new URL("../client/src/pages/DHgateShop.tsx", import.meta.url), "utf8");
const router = readFileSync(new URL("../server/dhgate-router.ts", import.meta.url), "utf8");
const engine = readFileSync(new URL("../server/dhgate-engine.ts", import.meta.url), "utf8");
test("DHgate shop links to requested live supplier categories", () => {
  for (const category of ["Shoes & Sneakers", "Shirts & Tops", "Pants & Bottoms", "Bags", "Belts", "Glasses & Eyewear", "Accessories", "Technology"]) assert.ok(shop.includes(category), category);
  assert.match(shop, /https:\/\/www\.dhgate\.com\/product\/search/);
  assert.match(shop, /target="_blank"/);
});
test("DHgate checkout is external and platform does not collect payment", () => {
  assert.doesNotMatch(router, /placeOrder:/);
  assert.doesNotMatch(router, /ADMIN_FEE_PERCENT|adminEarnings|Platform Earnings/);
  assert.match(router, /platformMarkup: 0/);
  assert.match(router, /platformPaymentCollection: false/);
});
test("legacy DHgate engine has no admin markup or wallet routing", () => {
  assert.doesNotMatch(engine, /ADMIN_FEE_PERCENT|ADMIN_WALLET|adminFeePercent|platformPrice|adminFee|44%/i);
});

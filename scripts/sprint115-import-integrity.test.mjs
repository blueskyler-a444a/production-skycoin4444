import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const importsSource = readFileSync(new URL("../shared/dhgate-shop-imports.ts", import.meta.url), "utf8");
const brandPolicy = readFileSync(new URL("../shared/brand-blocklist.ts", import.meta.url), "utf8");
const rawMatch = importsSource.match(/const RAW: ShopImportProduct\[\] = (\[[\s\S]*?\n\]);/);
assert.ok(rawMatch, "DHgate RAW import array must remain a parseable JSON-style array");
const imports = JSON.parse(rawMatch[1]);

test("every imported supplier URL is an exact DHgate product URL matching its item code", () => {
  assert.ok(imports.length > 0, "expected imported supplier records");
  for (const item of imports) {
    const url = new URL(item.supplierUrl);
    assert.ok(["dhgate.com", "www.dhgate.com"].includes(url.hostname), item.sku);
    assert.equal(url.protocol, "https:", item.sku);
    assert.match(url.pathname, new RegExp("/" + item.itemCode + "\\.html$"), item.sku);
    assert.ok(item.sku && item.itemCode && item.title && item.supplierStore, item.sku);
  }
});

test("supplier prices, seller metrics, and images use valid bounded source values", () => {
  for (const item of imports) {
    assert.ok(Number.isSafeInteger(item.supplierCostCents) && item.supplierCostCents > 0, item.sku);
    assert.ok(Number.isSafeInteger(item.retailPriceCents) && item.retailPriceCents > 0, item.sku);
    if (item.sellerFeedbackPercent !== null) assert.ok(item.sellerFeedbackPercent >= 0 && item.sellerFeedbackPercent <= 100, item.sku);
    if (item.rating !== null) assert.ok(item.rating >= 0 && item.rating <= 5, item.sku);
    if (item.reviews !== null) assert.ok(Number.isSafeInteger(item.reviews) && item.reviews >= 0, item.sku);
    if (item.sold !== null) assert.ok(Number.isSafeInteger(item.sold) && item.sold >= 0, item.sku);
    assert.match(item.sourceImageUrl, /^https:\/\//, item.sku);
    for (const image of [item.image, ...item.gallery]) {
      assert.ok(/^https:\/\//.test(image) || /^\/shop\/imported\/[A-Za-z0-9_-]+-(?:sm|md|lg)\.webp$/.test(image), item.sku);
    }
  }
});

test("branded and counterfeit-risk listings remain blocked, including Rolex", () => {
  assert.match(brandPolicy, /"rolex"/i);
  assert.match(brandPolicy, /export function findBlockedBrands/);
  assert.match(importsSource, /findBlockedBrands\(item\.title, item\.supplierStore, item\.supplierUrl\)/);
  assert.doesNotMatch(importsSource, /rolex/i, "DHgate import source must not contain Rolex listings");
});

test("no DHgate listing is presented as verified luxury inventory", () => {
  assert.doesNotMatch(importsSource, /authentic Rolex|Rolex certified|Rolex authenticated/i);
  assert.match(brandPolicy, /"rolex"/i);
});

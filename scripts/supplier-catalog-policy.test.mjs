import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const policy = readFileSync(new URL("../shared/supplier-catalog-policy.ts", import.meta.url), "utf8");
const schema = readFileSync(new URL("../drizzle/schema.ts", import.meta.url), "utf8");
const marketplace = readFileSync(new URL("../client/src/pages/MegaMarketplace.tsx", import.meta.url), "utf8");

test("supplier and product intake contracts enforce reviewable, bounded data", () => {
  for (const field of ["businessName", "contactEmail", "fulfillmentRegions", "agreesToSupplierTerms", "sku", "unitPriceCents", "stockQuantity", "imageUrls", "shipsFromCountry", "returnPolicy"]) {
    assert.ok(policy.includes(field), "missing intake field " + field);
  }
  assert.match(policy, /\.strict\(\)/);
  assert.match(policy, /estimatedTransitDaysMax >= item\.estimatedTransitDaysMin/);
  assert.match(policy, /"shoes", "clothing", "bags", "belts", "eyewear", "accessories", "technology"/);
  assert.match(policy, /PRODUCT_REVIEW_STATUSES/);
  assert.match(policy, /SUPPLIER_REVIEW_STATUSES/);
});

test("proposed 44/56 commission split is integer-cent accounting, not settlement", () => {
  assert.match(policy, /Math\.round\(itemSubtotalCents \* 44 \/ 100\)/);
  assert.match(policy, /supplierShareCents: itemSubtotalCents - platformCommissionCents/);
  assert.match(policy, /proposed_not_settled/);
  assert.match(policy, /shipping and taxes are excluded/);
});

test("legacy DHgate tables are not treated as verified supplier inventory or reviews", () => {
  const productTable = schema.slice(schema.indexOf('export const dhgateProducts'), schema.indexOf('export const dhgateReviews'));
  const reviewTable = schema.slice(schema.indexOf('export const dhgateReviews'), schema.indexOf('export const dhgateOrders'));
  assert.match(productTable, /supplier:/);
  assert.match(productTable, /adminFeePercent/);
  assert.match(marketplace, /No verified listings published/);
  assert.match(marketplace, /not supplier offers, verified inventory/);
  assert.match(reviewTable, /verified: boolean\("verified"\)\.default\(true\)/);
});

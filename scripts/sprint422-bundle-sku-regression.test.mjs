import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const bundles = readFileSync(new URL("../shared/shop-bundles.ts", import.meta.url), "utf8");
const imports = readFileSync(new URL("../shared/dhgate-shop-imports.ts", import.meta.url), "utf8");

const importedSkus = new Set([...imports.matchAll(/"sku":\s*"([^"]+)"/g)].map((match) => match[1]));

test("every publicly exposed shop bundle references only imported catalog SKUs", () => {
  const exposedBlock = bundles.split("export const SHOP_BUNDLES:")[1]?.split("export function getShopBundle")[0] ?? "";
  assert.ok(exposedBlock, "SHOP_BUNDLES export must remain explicit");
  const exposedSkus = [...exposedBlock.matchAll(/"((?:DS|SKU)-[^"]+)"/g)].map((match) => match[1]);
  for (const sku of exposedSkus) assert.ok(importedSkus.has(sku), `Unknown bundle SKU: ${sku}`);
});

test("missing bundle SKUs are reported and excluded before quote paths", () => {
  assert.match(bundles, /SHOP_BUNDLE_CATALOG_ISSUES/);
  assert.match(bundles, /SHOP_BUNDLE_DEFINITIONS\.filter/);
  assert.match(bundles, /bundle\.skus\.every\(\(sku\) => Boolean\(getDropshipProduct\(sku\)\)\)/);
  assert.match(bundles, /export function isBundleCatalogComplete/);
  assert.match(bundles, /throw new Error\(\`Bundle \${bundle\.id} references unavailable SKU \${sku}\`\)/);
});

test("the reported home-office SKU is not allowed into the public bundle catalog", () => {
  assert.match(bundles, /DS-BAG-LAPTOP/);
  assert.match(bundles, /SHOP_BUNDLE_CATALOG_ISSUES/);
  assert.match(bundles, /missingSkus/);
  assert.equal(importedSkus.has("DS-BAG-LAPTOP"), false);
});

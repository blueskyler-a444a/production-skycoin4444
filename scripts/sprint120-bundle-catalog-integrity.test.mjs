import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 120 hides bundles with incomplete catalog SKU sets", () => {
  const bundles = read("shared/shop-bundles.ts");
  assert.match(bundles, /export function isBundleCatalogComplete/);
  assert.match(bundles, /bundle\.skus\.every\(\(sku\) => getDropshipProduct\(sku\) !== null\)/);
  assert.match(bundles, /\.filter\(isBundleCatalogComplete\)/);
});

test("Sprint 120 keeps incomplete bundle quotes fail-closed", () => {
  const store = read("server/sprint101-store.ts");
  assert.match(store, /isBundleCatalogComplete/);
  assert.match(store, /if \(!bundle \|\| !isBundleCatalogComplete\(bundle\)\) return null/);
});

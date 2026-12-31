import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../client/src/pages/Marketplace.tsx", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../shared/super-shop-catalog.ts", import.meta.url), "utf8");

test("marketplace category filters use the canonical catalog taxonomy", () => {
  assert.match(page, /SUPER_SHOP_CATEGORIES\.map/);
  assert.match(page, /useState<SuperShopCategoryId>\("all"\)/);
  assert.match(page, /product\.category === category/);
  assert.doesNotMatch(page, /clothing-accessories|shoes-bags|shopCategoryForProduct/);
  for (const category of ["security-hardware", "privacy-gear", "field-manuals", "digital-editions", "encrypted-tools", "theme-packs", "open-source-bounties", "charity-bundles"]) {
    assert.ok(catalog.includes('id: "' + category + '"'), "missing canonical category " + category);
  }
});

test("marketplace does not label unrelated catalog records as fashion inventory", () => {
  assert.doesNotMatch(page, /Clothing & accessories|Shoes & bags/);
  assert.match(page, /No listings match this filter/);
  assert.match(page, /DropshipCatalog/);
});

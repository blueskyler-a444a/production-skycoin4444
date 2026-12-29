import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const catalog = readFileSync(new URL("../shared/dropship-catalog.ts", import.meta.url), "utf8");
const imports = readFileSync(new URL("../shared/dhgate-shop-imports.ts", import.meta.url), "utf8");
const ui = readFileSync(new URL("../client/src/components/DropshipCatalog.tsx", import.meta.url), "utf8");

test("fashion storefront exposes the requested categories without placeholder inventory", () => {
  for (const id of ["belts", "shoes", "pants", "shirts", "watches", "bags", "accessories"]) {
    assert.match(catalog, new RegExp('id: "' + id + '"'));
    assert.match(ui, /DROPSHIP_CATEGORIES\.map/);
  }
  assert.match(catalog, /DHGATE_SHOP_IMPORTS\s*\.filter/);
  assert.doesNotMatch(catalog, /product\("DS-(?:PANT|SHOE|BELT|SHIRT)-/);
  assert.match(catalog, /stock: 0/);
});

test("only exact DHgate supplier product URLs are carried into fashion listings", () => {
  assert.match(catalog, /supplierUrl: item\.supplierUrl/);
  assert.match(imports, /https:\/\/www\.dhgate\.com\/product\//);
  assert.doesNotMatch(ui, /selected\.supplierUrl/);
  assert.match(ui, /Supplier listing details are kept out of the public catalog/);
  assert.match(ui, /Confirm the supplier's current price, options, and availability/);
});

test("unpopulated fashion categories are not filled with invented listings", () => {
  assert.match(ui, /No verified DHgate imports in this category yet/);
  assert.match(catalog, /FASHION_CATEGORY_IDS\.has\(item\.category\)/);
});

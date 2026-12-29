import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../client/src/components/DropshipCatalog.tsx", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../shared/dropship-catalog.ts", import.meta.url), "utf8");

test("fashion storefront shows imported-listing counts for every requested category", () => {
  assert.match(page, /catalogOverview = trpc\.dropship\.catalog\.useQuery\(\{ query: "", category: "all" \}\)/);
  assert.match(page, /catalogOverview\.data\?\.products\.filter/);
  for (const category of ["belts", "shoes", "pants", "shirts", "watches", "bags", "accessories"]) {
    assert.ok(catalog.includes('id: "' + category + '"'), "missing fashion category " + category);
  }
  assert.match(page, /count === undefined \? "" :/);
});

test("catalog request failures are not mislabeled as empty inventory", () => {
  assert.match(page, /catalog\.isError/);
  assert.match(page, /Marketplace listings could not be loaded/);
  assert.match(page, /catalog\.refetch\(\)/);
  assert.match(page, /No verified DHgate imports in this category yet/);
});

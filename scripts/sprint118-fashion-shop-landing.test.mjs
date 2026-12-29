import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../client/src/components/DropshipCatalog.tsx", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../shared/dropship-catalog.ts", import.meta.url), "utf8");

test("fashion shop presents category coverage as imported leads, not live stock", () => {
  assert.match(page, /Fashion category availability/);
  assert.match(page, /Sourcing needed/);
  assert.match(page, /Supplier stock unconfirmed/);
  assert.match(page, /Counts below are imported catalog leads—not confirmed stock/);
  for (const category of ["belts", "shoes", "pants", "shirts", "watches", "bags", "accessories"]) {
    assert.ok(catalog.includes('id: "' + category + '"'), "missing category " + category);
  }
});

test("fashion product cards do not imply verified checkout or inventory", () => {
  assert.match(page, /Supplier check required/);
  assert.match(page, /stock and final supplier price unconfirmed/);
  assert.doesNotMatch(page, /· 3-method checkout/);
});

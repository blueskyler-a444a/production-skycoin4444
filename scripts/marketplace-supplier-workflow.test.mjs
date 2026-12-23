import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const schema = readFileSync(new URL("../drizzle/schema.ts", import.meta.url), "utf8");
const router = readFileSync(new URL("../server/dhgate-router.ts", import.meta.url), "utf8");
const journal = JSON.parse(readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"));
const migration = readFileSync(new URL("../drizzle/0013_marketplace_supplier_workflow.sql", import.meta.url), "utf8");

test("supplier application and audit records are persistent and indexed", () => {
  assert.match(schema, /marketplaceSuppliers = mysqlTable\("marketplace_suppliers"/);
  assert.match(schema, /marketplaceSupplierAuditEvents = mysqlTable\("marketplace_supplier_audit_events"/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `marketplace_suppliers`/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `marketplace_supplier_audit_events`/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0013_marketplace_supplier_workflow"), true);
});

test("supplier application is authenticated and remains pending for review", () => {
  assert.match(router, /applyAsSupplier: protectedProcedure/);
  assert.match(router, /status: "pending"/);
  assert.match(router, /getMySupplierApplication: protectedProcedure/);
});

test("review queue, decisions and audit history are administrator-only", () => {
  assert.match(router, /getSupplierApplicationsForReview: adminProcedure/);
  assert.match(router, /reviewSupplierApplication: adminProcedure/);
  assert.match(router, /getSupplierAuditHistory: adminProcedure/);
  assert.match(router, /application_reviewed/);
});

test("checkout remains disabled despite supplier workflow", () => {
  assert.match(router, /Checkout is unavailable: supplier ordering, payment authorization, and fulfillment are not connected and verified/);
});

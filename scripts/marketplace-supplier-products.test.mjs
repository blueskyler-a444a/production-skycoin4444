import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const schema = readFileSync(new URL("../drizzle/schema.ts", import.meta.url), "utf8");
const router = readFileSync(new URL("../server/dhgate-router.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../drizzle/0014_supplier_product_submissions.sql", import.meta.url), "utf8");
const journal = JSON.parse(readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"));

test("product records persist supplier ownership and moderation status", () => {
  assert.match(schema, /supplierId: int\("supplier_id"\)/);
  assert.match(schema, /reviewStatus: mysqlEnum\("review_status"/);
  assert.match(migration, /ADD COLUMN `supplier_id` int NULL/);
  assert.match(migration, /DEFAULT 'approved'/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0014_supplier_product_submissions"), true);
});

test("only verified supplier accounts can submit unpublished products", () => {
  assert.match(router, /submitSupplierProduct: protectedProcedure/);
  assert.match(router, /supplier\.status !== "verified"/);
  assert.match(router, /isActive: false/);
  assert.match(router, /reviewStatus: "submitted"/);
  assert.match(router, /getMySupplierProducts: protectedProcedure/);
  assert.match(router, /eq\(dhgateProducts\.supplierId, supplier\.id\)/);
});

test("public catalog only exposes approved and active products", () => {
  assert.match(router, /eq\(dhgateProducts\.isActive, true\), eq\(dhgateProducts\.reviewStatus, "approved"\)/);
});

test("admin review queue only contains submitted listings", () => {
  assert.match(router, /getAdminProductReviewQueue: adminProcedure[\s\S]*?eq\(dhgateProducts\.reviewStatus, "submitted"\)/);
});

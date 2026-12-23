import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const router = readFileSync(new URL("../server/dhgate-router.ts", import.meta.url), "utf8");
const trpc = readFileSync(new URL("../server/_core/trpc.ts", import.meta.url), "utf8");

test("checkout authentication import remains present after admin router changes", () => {
  assert.match(router, /import \{[^}]*protectedProcedure[^}]*\} from "\.\/\_core\/trpc"/);
});

test("supplier product publication review queue is admin-only", () => {
  assert.match(router, /getAdminProductReviewQueue: adminProcedure/);
  assert.match(router, /setProductPublication: adminProcedure/);
  assert.match(router, /\.update\(dhgateProducts\)/);
  assert.match(router, /\.set\(\{ isActive: input\.isActive \}\)/);
  assert.match(trpc, /ctx\.user\.role !== 'admin'/);
});

test("review API does not claim supplier verification or audit logging absent from schema", () => {
  assert.match(router, /current schema has[\s\S]*only isActive/);
  assert.doesNotMatch(router, /supplierVerified|moderationAuditLog/);
});

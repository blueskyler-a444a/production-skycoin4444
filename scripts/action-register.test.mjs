import test from "node:test";
import assert from "node:assert/strict";
import { validateActionRegister } from "./action-register.mjs";

const validRegister = () => ({
  registerId: "CAPA-2026-Q4",
  actions: [{
    id: "ACT-001",
    title: "Add a bounded dependency timeout",
    owner: "platform",
    source: "INC-2026-001",
    dueDate: "2027-01-15",
    status: "open",
  }],
});

test("accepts a valid open corrective action", () => {
  assert.deepEqual(validateActionRegister(validRegister()), { valid: true, errors: [] });
});

test("rejects non-object registers and missing action arrays", () => {
  assert.equal(validateActionRegister(null).valid, false);
  assert.ok(validateActionRegister({ registerId: "R" }).errors.includes("actions must be an array."));
});

test("requires action identity, title, owner, and source", () => {
  const record = validRegister();
  record.actions[0].owner = "";
  record.actions[0].source = "";
  const result = validateActionRegister(record);
  assert.ok(result.errors.some((error) => error.includes(".owner")));
  assert.ok(result.errors.some((error) => error.includes(".source")));
});

test("rejects duplicate action identifiers", () => {
  const record = validRegister();
  record.actions.push({ ...record.actions[0] });
  assert.ok(validateActionRegister(record).errors.some((error) => error.includes("unique")));
});

test("requires a real calendar date and recognized status", () => {
  const record = validRegister();
  record.actions[0].dueDate = "2027-02-31";
  record.actions[0].status = "finished";
  const result = validateActionRegister(record);
  assert.ok(result.errors.some((error) => error.includes("dueDate")));
  assert.ok(result.errors.some((error) => error.includes("status")));
});

test("requires verification evidence before marking an action done", () => {
  const record = validRegister();
  record.actions[0].status = "done";
  assert.ok(validateActionRegister(record).errors.some((error) => error.includes("verificationEvidence")));
  record.actions[0].verificationEvidence = "CI run 123 and linked deployment record";
  assert.equal(validateActionRegister(record).valid, true);
});

test("requires a blocker explanation for blocked actions", () => {
  const record = validRegister();
  record.actions[0].status = "blocked";
  assert.ok(validateActionRegister(record).errors.some((error) => error.includes("blocker")));
  record.actions[0].blocker = "Waiting for approved dependency credentials";
  assert.equal(validateActionRegister(record).valid, true);
});

test("allows an empty register for an initial rollout", () => {
  const record = validRegister();
  record.actions = [];
  assert.equal(validateActionRegister(record).valid, true);
});

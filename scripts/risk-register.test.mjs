import test from "node:test";
import assert from "node:assert/strict";
import { validateRiskRegister } from "./risk-register.mjs";

const validRegister = () => ({
  registerId: "RISK-REGISTER-001",
  risks: [{
    id: "RISK-001",
    description: "Dependency outage may interrupt API requests.",
    owner: "platform",
    likelihood: 3,
    impact: 4,
    mitigation: "Set bounded timeouts and test fallback behavior.",
    reviewDate: "2027-01-15",
    status: "mitigating",
  }],
});

test("accepts a complete mitigating risk", () => {
  assert.deepEqual(validateRiskRegister(validRegister()), { valid: true, errors: [] });
});

test("rejects non-object input and missing risks array", () => {
  assert.equal(validateRiskRegister(null).valid, false);
  assert.ok(validateRiskRegister({ registerId: "R" }).errors.some((e) => e.includes("risks")));
});

test("requires unique IDs and accountable ownership", () => {
  const register = validRegister();
  register.risks.push({ ...register.risks[0] });
  register.risks[0].owner = "";
  const result = validateRiskRegister(register);
  assert.ok(result.errors.some((e) => e.includes("unique")));
  assert.ok(result.errors.some((e) => e.includes("owner")));
});

test("bounds likelihood and impact to integer scores from one through five", () => {
  const register = validRegister();
  register.risks[0].likelihood = 0;
  register.risks[0].impact = 5.5;
  const result = validateRiskRegister(register);
  assert.ok(result.errors.some((e) => e.includes("likelihood")));
  assert.ok(result.errors.some((e) => e.includes("impact")));
});

test("rejects impossible review dates and unknown statuses", () => {
  const register = validRegister();
  register.risks[0].reviewDate = "2027-02-31";
  register.risks[0].status = "resolved";
  const result = validateRiskRegister(register);
  assert.ok(result.errors.some((e) => e.includes("reviewDate")));
  assert.ok(result.errors.some((e) => e.includes("status")));
});

test("requires explicit owner and timestamp for accepted risks", () => {
  const register = validRegister();
  register.risks[0].status = "accepted";
  const result = validateRiskRegister(register);
  assert.ok(result.errors.some((e) => e.includes("acceptanceOwner")));
  assert.ok(result.errors.some((e) => e.includes("acceptedAt")));
  register.risks[0].acceptanceOwner = "service owner";
  register.risks[0].acceptedAt = "2026-12-31T15:00:00.000Z";
  assert.equal(validateRiskRegister(register).valid, true);
});

test("requires closure evidence before closing a risk", () => {
  const register = validRegister();
  register.risks[0].status = "closed";
  assert.ok(validateRiskRegister(register).errors.some((e) => e.includes("closureEvidence")));
  register.risks[0].closureEvidence = "Verified mitigation and monitoring report";
  assert.equal(validateRiskRegister(register).valid, true);
});

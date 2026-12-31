#!/usr/bin/env node
/**
 * Validate operational risk register records.
 * Scoring is descriptive and does not replace a risk owner's judgment.
 */
import { readFileSync } from "node:fs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isDate = (value) => isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value))
  && new Date(value + "T00:00:00.000Z").toISOString().slice(0, 10) === value;
const STATUSES = new Set(["open", "mitigating", "accepted", "closed"]);

export function validateRiskRegister(register) {
  const errors = [];
  if (!isRecord(register)) return { valid: false, errors: ["Risk register must be a JSON object."] };
  if (!isText(register.registerId)) errors.push("registerId is required.");
  if (!Array.isArray(register.risks)) {
    errors.push("risks must be an array.");
    return { valid: false, errors };
  }
  const ids = new Set();
  register.risks.forEach((risk, index) => {
    const at = `risks[${index}]`;
    if (!isRecord(risk)) {
      errors.push(`${at} must be an object.`);
      return;
    }
    for (const field of ["id", "description", "owner", "mitigation"]) {
      if (!isText(risk[field])) errors.push(`${at}.${field} is required.`);
    }
    if (isText(risk.id)) {
      if (ids.has(risk.id)) errors.push(`${at}.id must be unique.`);
      ids.add(risk.id);
    }
    for (const field of ["likelihood", "impact"]) {
      if (!Number.isInteger(risk[field]) || risk[field] < 1 || risk[field] > 5) {
        errors.push(`${at}.${field} must be an integer from 1 to 5.`);
      }
    }
    if (!isDate(risk.reviewDate)) errors.push(`${at}.reviewDate must be a valid YYYY-MM-DD date.`);
    if (!STATUSES.has(risk.status)) errors.push(`${at}.status is invalid.`);
    if (risk.status === "accepted") {
      if (!isText(risk.acceptanceOwner)) errors.push(`${at}.acceptanceOwner is required for accepted risks.`);
      if (!isText(risk.acceptedAt) || Number.isNaN(Date.parse(risk.acceptedAt))) {
        errors.push(`${at}.acceptedAt must be a valid timestamp for accepted risks.`);
      }
    }
    if (risk.status === "closed" && !isText(risk.closureEvidence)) {
      errors.push(`${at}.closureEvidence is required for closed risks.`);
    }
  });
  return { valid: errors.length === 0, errors };
}

function main() {
  const path = process.argv[2];
  if (!path || path === "--help") {
    process.stdout.write("Usage: node scripts/risk-register.mjs <register.json>\n");
    process.exitCode = path === "--help" ? 0 : 2;
    return;
  }
  try {
    const result = validateRiskRegister(JSON.parse(readFileSync(path, "utf8")));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to validate risk register: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

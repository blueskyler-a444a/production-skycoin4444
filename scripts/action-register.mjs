#!/usr/bin/env node
/**
 * Validate corrective-action tracking records.
 * This validates record structure only; it does not prove work was completed.
 */
import { readFileSync } from "node:fs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isDate = (value) => isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value + "T00:00:00.000Z").toISOString().slice(0, 10) === value;
const STATUSES = new Set(["open", "in_progress", "blocked", "done", "deferred"]);

export function validateActionRegister(register) {
  const errors = [];
  if (!isRecord(register)) return { valid: false, errors: ["Register must be a JSON object."] };
  if (!isText(register.registerId)) errors.push("registerId is required.");
  if (!Array.isArray(register.actions)) {
    errors.push("actions must be an array.");
    return { valid: false, errors };
  }

  const ids = new Set();
  register.actions.forEach((action, index) => {
    const at = `actions[${index}]`;
    if (!isRecord(action)) {
      errors.push(`${at} must be an object.`);
      return;
    }
    for (const field of ["id", "title", "owner", "source"]) {
      if (!isText(action[field])) errors.push(`${at}.${field} is required.`);
    }
    if (isText(action.id)) {
      if (ids.has(action.id)) errors.push(`${at}.id must be unique.`);
      ids.add(action.id);
    }
    if (!isDate(action.dueDate)) errors.push(`${at}.dueDate must be a YYYY-MM-DD date.`);
    if (!STATUSES.has(action.status)) errors.push(`${at}.status is invalid.`);
    if (action.status === "done" && !isText(action.verificationEvidence)) {
      errors.push(`${at}.verificationEvidence is required when status is done.`);
    }
    if (action.status === "blocked" && !isText(action.blocker)) {
      errors.push(`${at}.blocker is required when status is blocked.`);
    }
  });
  return { valid: errors.length === 0, errors };
}

function main() {
  const path = process.argv[2];
  if (!path || path === "--help") {
    process.stdout.write("Usage: node scripts/action-register.mjs <register.json>\n");
    process.exitCode = path === "--help" ? 0 : 2;
    return;
  }
  try {
    const result = validateActionRegister(JSON.parse(readFileSync(path, "utf8")));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to validate action register: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

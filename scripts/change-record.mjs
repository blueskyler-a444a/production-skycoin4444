#!/usr/bin/env node
/**
 * Validate change-control records. This tool validates metadata only and
 * never executes or authorizes a change.
 */
import { readFileSync } from "node:fs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isTimestamp = (value) => isText(value) && !Number.isNaN(Date.parse(value));
const LEVELS = new Set(["low", "medium", "high", "critical"]);
const STATUSES = new Set(["proposed", "approved", "scheduled", "in_progress", "completed", "rolled_back", "cancelled"]);
const DECISIONS = new Set(["pending", "approved", "rejected"]);

export function validateChangeRecord(change) {
  const errors = [];
  if (!isRecord(change)) return { valid: false, errors: ["Change record must be a JSON object."] };
  for (const field of ["changeId", "summary", "requester", "owner", "environment", "implementationPlan", "rollbackPlan", "validationPlan"]) {
    if (!isText(change[field])) errors.push(`${field} is required.`);
  }
  if (!LEVELS.has(change.riskLevel)) errors.push("riskLevel is invalid.");
  if (!STATUSES.has(change.status)) errors.push("status is invalid.");
  if (!isTimestamp(change.plannedStart)) errors.push("plannedStart must be a valid timestamp.");
  if (!isTimestamp(change.plannedEnd)) errors.push("plannedEnd must be a valid timestamp.");
  if (isTimestamp(change.plannedStart) && isTimestamp(change.plannedEnd)
      && Date.parse(change.plannedEnd) <= Date.parse(change.plannedStart)) {
    errors.push("plannedEnd must be later than plannedStart.");
  }
  if (!Array.isArray(change.approvals)) {
    errors.push("approvals must be an array.");
  } else {
    const roles = new Set();
    change.approvals.forEach((approval, index) => {
      const at = `approvals[${index}]`;
      if (!isRecord(approval)) {
        errors.push(`${at} must be an object.`);
        return;
      }
      for (const field of ["role", "approver"]) {
        if (!isText(approval[field])) errors.push(`${at}.${field} is required.`);
      }
      if (!DECISIONS.has(approval.decision)) errors.push(`${at}.decision is invalid.`);
      if (!isTimestamp(approval.decidedAt)) errors.push(`${at}.decidedAt must be a valid timestamp.`);
      if (isText(approval.role)) {
        if (roles.has(approval.role)) errors.push(`${at}.role must be unique.`);
        roles.add(approval.role);
      }
    });
  }
  const hasApproval = Array.isArray(change.approvals)
    && change.approvals.some((item) => isRecord(item) && item.decision === "approved");
  if (["approved", "scheduled", "in_progress", "completed"].includes(change.status) && !hasApproval) {
    errors.push("An approved decision is required before this status.");
  }
  if (change.status === "completed") {
    if (!isText(change.implementationEvidence)) errors.push("implementationEvidence is required for completed changes.");
    if (!isText(change.postChangeVerification)) errors.push("postChangeVerification is required for completed changes.");
  }
  if (change.status === "rolled_back" && !isText(change.rollbackEvidence)) {
    errors.push("rollbackEvidence is required for rolled-back changes.");
  }
  return { valid: errors.length === 0, errors };
}

function main() {
  const path = process.argv[2];
  if (!path || path === "--help") {
    process.stdout.write("Usage: node scripts/change-record.mjs <change.json>\n");
    process.exitCode = path === "--help" ? 0 : 2;
    return;
  }
  try {
    const result = validateChangeRecord(JSON.parse(readFileSync(path, "utf8")));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to validate change record: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

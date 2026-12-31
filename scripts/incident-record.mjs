#!/usr/bin/env node
/**
 * Validate a machine-readable incident record.
 * This utility validates structure only; it does not create tickets, notify users,
 * query monitoring systems, or establish that supplied incident facts are true.
 */
import { readFileSync } from "node:fs";

const SEVERITIES = new Set(["SEV1", "SEV2", "SEV3", "SEV4"]);
const STATUSES = new Set(["open", "investigating", "mitigated", "resolved", "closed"]);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isTimestamp = (value) => isText(value) && !Number.isNaN(Date.parse(value));

export function validateIncidentRecord(record) {
  const errors = [];
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return { valid: false, errors: ["Incident record must be a JSON object."] };
  }

  if (!isText(record.id) || !/^[A-Za-z0-9][A-Za-z0-9._-]{2,63}$/.test(record.id)) {
    errors.push("id must be 3–64 characters using letters, numbers, dot, underscore, or hyphen.");
  }
  if (!isText(record.title)) errors.push("title is required.");
  if (!SEVERITIES.has(record.severity)) errors.push("severity must be SEV1, SEV2, SEV3, or SEV4.");
  if (!STATUSES.has(record.status)) errors.push("status must be open, investigating, mitigated, resolved, or closed.");
  if (!isTimestamp(record.detectedAt)) errors.push("detectedAt must be a valid timestamp.");
  if (!isText(record.summary)) errors.push("summary is required.");
  if (!Array.isArray(record.affectedServices) || record.affectedServices.length === 0 ||
      !record.affectedServices.every(isText)) {
    errors.push("affectedServices must be a non-empty array of service names.");
  }
  if (!Array.isArray(record.timeline) || record.timeline.length === 0) {
    errors.push("timeline must contain at least one event.");
  } else {
    record.timeline.forEach((event, index) => {
      if (!event || typeof event !== "object" || Array.isArray(event)) {
        errors.push(`timeline[${index}] must be an object.`);
        return;
      }
      if (!isTimestamp(event.at)) errors.push(`timeline[${index}].at must be a valid timestamp.`);
      if (!isText(event.action)) errors.push(`timeline[${index}].action is required.`);
    });
  }

  if (record.status === "resolved" || record.status === "closed") {
    if (!isTimestamp(record.resolvedAt)) errors.push("resolvedAt is required for resolved or closed incidents.");
    if (!isText(record.resolutionSummary)) errors.push("resolutionSummary is required for resolved or closed incidents.");
  }
  if (record.owner !== undefined && !isText(record.owner)) errors.push("owner must be a non-empty string when supplied.");
  if (record.followUpActions !== undefined &&
      (!Array.isArray(record.followUpActions) || !record.followUpActions.every((item) => {
        return item && typeof item === "object" && isText(item.action) &&
          isText(item.owner) && isTimestamp(item.dueAt);
      }))) {
    errors.push("followUpActions must contain action, owner, and valid dueAt for every item.");
  }

  return { valid: errors.length === 0, errors };
}

function main() {
  const inputPath = process.argv[2];
  if (!inputPath || inputPath === "--help") {
    process.stdout.write("Usage: node scripts/incident-record.mjs <incident.json>\n");
    process.exitCode = inputPath === "--help" ? 0 : 2;
    return;
  }
  try {
    const record = JSON.parse(readFileSync(inputPath, "utf8"));
    const result = validateIncidentRecord(record);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to read incident record: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

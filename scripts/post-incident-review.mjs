#!/usr/bin/env node
/**
 * Validate a blameless post-incident review record.
 * Structural validation only: this tool does not verify incident facts,
 * determine root cause, assign owners, or approve operational changes.
 */
import { readFileSync } from "node:fs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const isTimestamp = (value) => isText(value) && !Number.isNaN(Date.parse(value));
const ACTION_STATUSES = new Set(["open", "in_progress", "done", "deferred"]);

export function validatePostIncidentReview(review) {
  const errors = [];
  if (!isRecord(review)) {
    return { valid: false, errors: ["Review must be a JSON object."] };
  }

  for (const field of ["incidentId", "title", "summary", "impact"]) {
    if (!isText(review[field])) errors.push(`${field} is required.`);
  }
  if (!isTimestamp(review.reviewedAt)) errors.push("reviewedAt must be a valid timestamp.");

  if (!Array.isArray(review.timeline) || review.timeline.length === 0) {
    errors.push("timeline must contain at least one event.");
  } else {
    review.timeline.forEach((event, index) => {
      if (!isRecord(event)) {
        errors.push(`timeline[${index}] must be an object.`);
        return;
      }
      if (!isTimestamp(event.at)) errors.push(`timeline[${index}].at must be a valid timestamp.`);
      if (!isText(event.event)) errors.push(`timeline[${index}].event is required.`);
    });
  }

  for (const field of ["contributingFactors", "whatWentWell", "whatWentPoorly"]) {
    if (!Array.isArray(review[field]) || review[field].length === 0 || !review[field].every(isText)) {
      errors.push(`${field} must be an array of non-empty strings.`);
    }
  }

  if (!Array.isArray(review.actionItems)) {
    errors.push("actionItems must be an array.");
  } else {
    review.actionItems.forEach((item, index) => {
      if (!isRecord(item)) {
        errors.push(`actionItems[${index}] must be an object.`);
        return;
      }
      if (!isText(item.action)) errors.push(`actionItems[${index}].action is required.`);
      if (!isText(item.owner)) errors.push(`actionItems[${index}].owner is required.`);
      if (!isTimestamp(item.dueAt)) errors.push(`actionItems[${index}].dueAt must be a valid timestamp.`);
      if (!ACTION_STATUSES.has(item.status)) {
        errors.push(`actionItems[${index}].status must be open, in_progress, done, or deferred.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

function main() {
  const inputPath = process.argv[2];
  if (!inputPath || inputPath === "--help") {
    process.stdout.write("Usage: node scripts/post-incident-review.mjs <review.json>\\n");
    process.exitCode = inputPath === "--help" ? 0 : 2;
    return;
  }
  try {
    const review = JSON.parse(readFileSync(inputPath, "utf8"));
    const result = validatePostIncidentReview(review);
    process.stdout.write(JSON.stringify(result, null, 2) + "\\n");
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to read post-incident review: ${error.message}\\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

#!/usr/bin/env node
/**
 * Validate metadata for a release/incident evidence bundle.
 * Does not read files, calculate hashes, or authenticate the source system.
 */
import { readFileSync } from "node:fs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const SHA256 = /^[a-f0-9]{64}$/;
const CLASSIFICATIONS = new Set(["public", "internal", "restricted"]);

function safeRelativePath(value) {
  if (!isText(value) || value.startsWith("/") || value.includes("\\")) return false;
  const parts = value.split("/");
  return parts.every((part) => part.length > 0 && part !== "." && part !== "..");
}

export function validateEvidenceManifest(manifest) {
  const errors = [];
  if (!isRecord(manifest)) return { valid: false, errors: ["Manifest must be a JSON object."] };
  for (const field of ["bundleId", "createdAt", "purpose"]) {
    if (!isText(manifest[field])) errors.push(`${field} is required.`);
  }
  if (isText(manifest.createdAt) && Number.isNaN(Date.parse(manifest.createdAt))) {
    errors.push("createdAt must be a valid timestamp.");
  }
  if (!Array.isArray(manifest.items) || manifest.items.length === 0) {
    errors.push("items must contain at least one evidence item.");
    return { valid: false, errors };
  }
  const ids = new Set();
  manifest.items.forEach((item, index) => {
    const at = `items[${index}]`;
    if (!isRecord(item)) {
      errors.push(`${at} must be an object.`);
      return;
    }
    for (const field of ["id", "path", "mediaType", "source"]) {
      if (!isText(item[field])) errors.push(`${at}.${field} is required.`);
    }
    if (isText(item.id)) {
      if (ids.has(item.id)) errors.push(`${at}.id must be unique.`);
      ids.add(item.id);
    }
    if (!safeRelativePath(item.path)) errors.push(`${at}.path must be a safe relative path.`);
    if (!SHA256.test(item.sha256 ?? "")) errors.push(`${at}.sha256 must be a lowercase SHA-256 digest.`);
    if (!CLASSIFICATIONS.has(item.classification)) errors.push(`${at}.classification is invalid.`);
  });
  return { valid: errors.length === 0, errors };
}

function main() {
  const path = process.argv[2];
  if (!path || path === "--help") {
    process.stdout.write("Usage: node scripts/evidence-manifest.mjs <manifest.json>\n");
    process.exitCode = path === "--help" ? 0 : 2;
    return;
  }
  try {
    const result = validateEvidenceManifest(JSON.parse(readFileSync(path, "utf8")));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to validate evidence manifest: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

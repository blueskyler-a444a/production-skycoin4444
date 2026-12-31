#!/usr/bin/env node
/**
 * Fail-closed release evidence validator.
 * Consumes a manually assembled JSON evidence file; it does not query services,
 * deploy, mutate production, or imply that evidence is authentic.
 */
import { readFileSync } from "node:fs";

const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;

export function evaluateReleaseEvidence(evidence) {
  const blockers = [];
  if (!evidence || typeof evidence !== "object" || Array.isArray(evidence)) {
    return { schemaVersion: 1, status: "blocked", blockers: ["Evidence must be a JSON object."] };
  }

  const commitSha = evidence.commitSha;
  if (!isNonEmptyString(commitSha)) blockers.push("commitSha is required.");

  const requirePassingCheck = (name, check) => {
    if (!check || typeof check !== "object") {
      blockers.push(`${name} evidence is missing.`);
      return;
    }
    if (check.status !== "passed") blockers.push(`${name} status must be passed.`);
    if (!isNonEmptyString(check.commitSha) || check.commitSha !== commitSha) {
      blockers.push(`${name} commitSha must match the release commitSha.`);
    }
    if (!isNonEmptyString(check.runUrl)) blockers.push(`${name} runUrl is required.`);
  };

  requirePassingCheck("build", evidence.build);
  requirePassingCheck("tests", evidence.tests);

  const sentry = evidence.sentry;
  if (!sentry || typeof sentry !== "object") {
    blockers.push("Sentry evidence is missing.");
  } else {
    if (!Number.isInteger(sentry.openCriticalErrors) || sentry.openCriticalErrors !== 0) {
      blockers.push("Sentry openCriticalErrors must be the verified integer 0.");
    }
    if (!isNonEmptyString(sentry.checkedAt) || Number.isNaN(Date.parse(sentry.checkedAt))) {
      blockers.push("Sentry checkedAt must be a valid timestamp.");
    }
    if (!isNonEmptyString(sentry.dashboardUrl)) blockers.push("Sentry dashboardUrl is required.");
  }

  const deployment = evidence.deployment;
  if (!deployment || typeof deployment !== "object") {
    blockers.push("Production deployment evidence is missing.");
  } else {
    if (deployment.environment !== "production") blockers.push("Deployment environment must be production.");
    if (deployment.status !== "succeeded") blockers.push("Production deployment status must be succeeded.");
    if (!isNonEmptyString(deployment.commitSha) || deployment.commitSha !== commitSha) {
      blockers.push("Deployed commitSha must match the release commitSha.");
    }
    if (!isNonEmptyString(deployment.url)) blockers.push("Production deployment url is required.");
  }

  return {
    schemaVersion: 1,
    status: blockers.length === 0 ? "eligible-for-human-review" : "blocked",
    commitSha: isNonEmptyString(commitSha) ? commitSha : null,
    blockers,
    note: "This validates supplied fields only. It does not authenticate evidence or authorize deployment.",
  };
}

function main() {
  const inputPath = process.argv[2];
  if (!inputPath || inputPath === "--help") {
    process.stdout.write("Usage: node scripts/release-evidence-gate.mjs <evidence.json>\n");
    process.exitCode = inputPath === "--help" ? 0 : 2;
    return;
  }
  try {
    const evidence = JSON.parse(readFileSync(inputPath, "utf8"));
    const result = evaluateReleaseEvidence(evidence);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (result.status === "blocked") process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Unable to read release evidence: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

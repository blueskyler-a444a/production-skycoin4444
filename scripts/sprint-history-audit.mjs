#!/usr/bin/env node
/**
 * Audit sprint-number claims in a GitHub pull-request JSON export.
 * A merged PR is only a merged claim; this tool never marks a sprint complete.
 */
import { readFileSync } from "node:fs";

const SPRINT_CLAIM = /\bsprints?\s+(\d+)(?:\s*[–—-]\s*(\d+))?/gi;

export function extractSprintClaims(title = "") {
  const claims = [];
  for (const match of String(title).matchAll(SPRINT_CLAIM)) {
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start) continue;
    claims.push({ start, end });
  }
  return claims;
}

function disposition(pr) {
  if (pr.merged_at) return "merged_claim_requires_code_test_review_evidence";
  if (pr.state === "open") return pr.draft ? "open_draft_unverified" : "open_unmerged_unverified";
  return "closed_without_merge";
}

export function auditSprintHistory(pulls, { first = 1, last = 616 } = {}) {
  if (!Array.isArray(pulls)) throw new TypeError("Pull request export must be an array.");
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first) {
    throw new RangeError("Invalid sprint range.");
  }
  const claims = [];
  for (const pr of pulls) {
    if (!pr || typeof pr !== "object" || !Number.isInteger(pr.number)) continue;
    const title = String(pr.title ?? "");
    const roadmapLike = /roadmap|development program|sprint plan/i.test(title);
    for (const range of extractSprintClaims(title)) {
      const start = Math.max(first, range.start);
      const end = Math.min(last, range.end);
      if (start > end) continue;
      claims.push({
        pullRequest: pr.number,
        title,
        start: range.start,
        end: range.end,
        state: pr.state ?? "unknown",
        draft: Boolean(pr.draft),
        merged: Boolean(pr.merged_at),
        base: pr.base?.ref ?? pr.base ?? null,
        head: pr.head?.ref ?? pr.head ?? null,
        disposition: disposition(pr),
        roadmapLike,
      });
    }
  }

  const bySprint = new Map();
  for (const claim of claims) {
    for (let sprint = Math.max(first, claim.start); sprint <= Math.min(last, claim.end); sprint++) {
      if (!bySprint.has(sprint)) bySprint.set(sprint, []);
      bySprint.get(sprint).push(claim);
    }
  }

  const sprints = [];
  for (let sprint = first; sprint <= last; sprint++) {
    const entries = bySprint.get(sprint) ?? [];
    let status = "no_pull_request_title_claim_found";
    if (entries.length > 1) status = "duplicate_or_ambiguous_claims";
    else if (entries.length === 1 && entries[0].roadmapLike) status = "roadmap_or_program_claim_only";
    else if (entries.length === 1) status = entries[0].disposition;
    sprints.push({ sprint, status, pullRequests: entries.map((entry) => entry.pullRequest) });
  }

  const counts = {};
  for (const item of sprints) counts[item.status] = (counts[item.status] ?? 0) + 1;
  return {
    range: { first, last },
    pullRequestsExamined: pulls.length,
    titleClaimsFound: claims.length,
    counts,
    claims,
    sprints,
    completionWarning: "No sprint is marked complete by title or merge status. Verify implementation, tests, CI, independent review, and integration evidence separately.",
  };
}

function main() {
  const path = process.argv[2];
  if (!path || path === "--help") {
    process.stdout.write("Usage: node scripts/sprint-history-audit.mjs <github-pulls.json>\n");
    process.exitCode = path === "--help" ? 0 : 2;
    return;
  }
  try {
    const pulls = JSON.parse(readFileSync(path, "utf8"));
    process.stdout.write(JSON.stringify(auditSprintHistory(pulls), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(`Unable to audit sprint history: ${error.message}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

# Sprint history reconciliation — initial baseline

**Snapshot:** 2026-12-31  
**Scope:** GitHub pull-request metadata for this repository, PRs returned by the all-state API listing (129 records, PR numbers through #142). This is an initial title-level inventory, not a source-code or test audit.

## Findings

The pull-request title scan found:

- 129 pull-request records: 62 merged, 46 open drafts, 20 open non-draft PRs, and 1 closed without merge.
- 372 distinct sprint numbers mentioned in at least one PR title within 1–616.
- 244 sprint numbers with no matching PR-title claim.
- 214 sprint numbers with multiple PR-title claims. Most of the high-number collisions are caused by overlapping roadmap-range titles; they are not 214 independent implementation duplicates.

**None of these counts means a sprint is complete.** A title claim, roadmap, open PR, merged PR, or file named after a sprint is insufficient. Completion requires implementation evidence, focused tests, commit-bound passing CI, independent review, and integration evidence.

## Clear duplicate or conflicting title claims

| Sprint(s) | Pull requests | Initial interpretation |
|---|---|---|
| 72 | #2, #17 | Two different features claim Sprint 72. |
| 95 | #42, #61 | Original and follow-up both claim Sprint 95. |
| 103 | #55, #106 | Ecosystem work and SKYCOIN44 verification both claim Sprint 103. |
| 104 | #52, #107 | Durable notifications/release audit and token tests both claim Sprint 104. |
| 105 | #53, #108 | HOPE/onboarding and rewards simulation both claim Sprint 105. |
| 106 | #57, #65, #109 | Token features, SkyTrade market-data reliability, and rewards prototype all claim Sprint 106. |
| 107–111 | #83–#87, #110–#114 | The later SkyTrade and rewards/roadmap sequences reuse Sprint 107–111. |
| 414–513 | #120, #132 | Two separate PRs claim this 100-sprint range. |
| 415–424 | #121 overlaps #120 and #132 | PR #121's title says roadmap 514–713 but also calls its implementation Sprint 415. |
| 514–613 | #121, #133 | The roadmap range in #121 overlaps the incident-response roadmap in #133. |
| 517–616 | #121, #136 | The #121 range also overlaps the later #136 development program. |
| 518–522 | #121, #133, #136 and #138–#142 | These later individual implementation PRs are inside overlapping roadmap ranges; roadmap claims must not count as implementations. |

## High-priority reconciliation cases

1. **PR #121 is an out-of-range roadmap claim.** Its title says Sprints 514–713, beyond the requested 616 boundary, while its named implementation is Sprint 415. Separate the actual Sprint 415 work from its proposed future range.
2. **PRs #120 and #132 both claim Sprints 414–513.** Compare their diffs and tests; retain one canonical owner per sprint and classify the other as duplicate, superseded, or distinct work with a corrected sprint number.
3. **PRs #121, #133, and #136 overlap across 514–616.** Treat the roadmap portions as planned only. Evaluate individual implementation PRs separately.
4. **Sprint 106 has at least three competing feature claims.** Determine whether the work belongs under one canonical sprint with sub-work items or whether the sprint numbering must be reassigned.
5. **Several early sprint PRs are open drafts or closed without merge.** Do not count those as integrated even when code or tests exist on their branches.

## Classification rules

Use exactly one primary status per sprint:

- `implemented_verified`: implementation, focused tests, passing CI tied to the commit, independent review, and merge/integration evidence all exist.
- `implemented_unverified`: code exists, but one or more required verification/review/integration gates are missing.
- `partial`: only part of the defined scope is implemented.
- `planned_only`: roadmap/specification without implementation.
- `blocked`: a specific dependency or safety condition prevents progress.
- `duplicate_ambiguous`: competing claims have not been reconciled.
- `missing`: no credible implementation or plan evidence has been located.

A sprint title scan may identify candidates for these statuses but cannot assign `implemented_verified`.

## Repeatable metadata scan

Export all PRs as JSON and run:

```sh
node scripts/sprint-history-audit.mjs ./github-pulls.json > sprint-history-audit.json
node --test scripts/sprint-history-audit.test.mjs
```

The utility deliberately labels merged PRs as merged claims requiring further evidence. It does not inspect diffs, tests, CI, reviews, or deployment logs.

## Next audit pass

1. Build a canonical 1–616 registry with one row per sprint.
2. Inspect all sprint-named PR diffs, including closed and unmerged PRs.
3. Link each claimed implementation to tests and commit-specific CI.
4. Retrieve review submissions and merge commits; distinguish author checks from independent review.
5. Resolve duplicate numbers and roadmap overlaps before assigning additional work.
6. Preserve all unresolved items as incomplete.

## Current new work

Sprints 518–521 have successful GitHub `verify` checks on their current PR heads, but no independent review submissions have been recorded. Sprint 522 is open as PR #142; its CI and review are pending. These are therefore not marked `implemented_verified`.

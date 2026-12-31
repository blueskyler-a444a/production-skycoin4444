# Sprint 312 — CI LOC baseline evidence

## Purpose
Capture a reproducible LOC report for each CI commit so maintainers can select and record a reviewed baseline. The report is uploaded as a GitHub Actions artifact named `loc-audit-<commit-sha>` and retained for 90 days.

## CI behavior
After checkout, CI runs:

```sh
node scripts/loc-audit.mjs --json > loc-audit-report.json
```

The artifact includes the exact commit SHA, generation timestamp, counting method, category totals, and exclusion counters. It is evidence for that commit only; it is not automatically a permanent project baseline.

## How to establish the official baseline
1. Select a reviewed commit after the LOC audit implementation has passed its dedicated tests.
2. Open the successful CI run for that exact commit.
3. Download the `loc-audit-<commit-sha>` artifact.
4. Review category classification and skipped-file counts.
5. Record the selected commit SHA, artifact, run URL, date, and totals in the project's LOC baseline register.
6. Keep subsequent comparisons on the same counting-method/schema version. If the counting policy changes, create a new baseline version rather than comparing unlike measurements.

## Current baseline status
**Not yet established.** This GitHub authoring step cannot execute the repository in CI or produce a trustworthy measured total. No numeric LOC value is fabricated or checked into the repository. The first successful workflow run after the audit is merged can supply the candidate evidence; a maintainer must review and designate it.

## Limitations
- Git-tracked files only; untracked local files are not counted.
- Physical lines are not semantic source lines; comments are included.
- Extension and path classification is heuristic and must be reviewed.
- LOC does not establish quality, productivity, complexity, security, value, or production readiness.
- CI artifact retention is 90 days; preserve the selected baseline separately if long-term comparison is required.

## Acceptance criteria
- CI generates the JSON report for the exact checked-out commit.
- The artifact name includes the commit SHA and upload failure fails the workflow.
- The report schema and counting policy are documented.
- The official baseline remains explicitly pending until a successful run is reviewed.

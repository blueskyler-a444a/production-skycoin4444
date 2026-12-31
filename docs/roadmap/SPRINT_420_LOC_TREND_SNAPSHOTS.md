# Sprint 420 — Historical LOC trend snapshots

## Goal
Provide a deterministic, read-only way to compare multiple previously generated LOC audit reports over time.

## Implementation
- Added `buildLocTrend(reports)` to `scripts/loc-audit.mjs`.
- Validates every report against schema v3 and requires a parseable `generatedAt` timestamp and nonempty commit identifier.
- Rejects mixed schema/counting-policy histories rather than producing misleading trend lines.
- Produces chronologically sorted snapshots with totals, per-category counts, commit identifiers, and the policy fingerprint.
- Does not read or write baseline files and does not create or overwrite snapshots on disk.

## Tests added
- Chronological ordering and totals for compatible snapshots.
- Empty input, invalid timestamps, missing commit identifiers, and policy mismatch rejection.

## Verification status
Tests were authored but not executed in this GitHub-only workflow. Run `pnpm test:static` in a checkout before merging.

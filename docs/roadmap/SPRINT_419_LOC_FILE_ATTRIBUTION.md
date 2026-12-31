# Sprint 419 — File-level LOC change attribution

## Objective
Identify which tracked repository paths account for LOC changes between two compatible audit reports.

## Implementation
- Include per-file category, language, file count, physical lines, nonblank lines, blank lines, and ratios in audit output.
- Add deterministic file attribution for added, removed, and changed paths.
- Include per-file deltas in the existing compatible-report comparison.
- Reject unsafe path keys during report schema validation.
- Increment the report schema to version 3 and counting-policy version to 2 because the report contract and fingerprinted policy have changed.

## Verification
Run:
```sh
node --test scripts/loc-audit.test.mjs
pnpm loc:audit -- --json
```
Tests were not executed in this GitHub authoring session.

## Compatibility
Schema v2 reports are intentionally not comparable with schema v3 reports. Generate a fresh baseline after adopting this change. Do not silently upgrade old reports.

## Interpretation and limits
File attribution reports aggregate line-count changes by path. It does not provide a token-level or line-level patch explanation, prove authorship, or assess code quality.

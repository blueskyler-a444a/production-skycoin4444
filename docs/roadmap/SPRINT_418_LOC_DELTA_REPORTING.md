# Sprint 418 — Commit-to-commit LOC delta reporting

## Objective
Calculate signed line-count changes between two validated LOC reports without presenting incompatible reports as comparable.

## Implementation
- Add `buildLocDelta(current, baseline)`.
- Reuse Sprint 417 compatibility checks before calculating any differences.
- Report signed changes for files, physical lines, nonblank lines, and blank lines.
- Break down changes by category, including categories present on only one side.
- Preserve current and baseline commit identifiers when present.
- Return `comparable: false` and no delta when schema or policy compatibility fails.

## Verification
Run:
```sh
node --test scripts/loc-audit.test.mjs
```
Tests were not executed in this GitHub authoring session.

## Interpretation
Positive values indicate an increase in the current report; negative values indicate a decrease. A LOC delta measures repository size changes only. It does not measure quality, completeness, security, or production readiness.

## Limitations
The helper compares aggregate report totals and categories. It does not yet identify individual added, removed, or modified paths. Reports must be generated from the intended commits and their provenance reviewed independently.

# Sprint 314 — Aggregate line-ratio metrics

## Purpose
Add blank-line and nonblank-line ratios to the LOC report as descriptive composition metrics.

## Output
Each category, language, and overall total now exposes:
- `blankLineRatio`: blank lines divided by physical lines.
- `nonblankLineRatio`: nonblank lines divided by physical lines.

Ratios are numeric values from 0 to 1, rounded to four decimal places. A zero-line group reports both ratios as 0 to avoid division by zero. Ratios are calculated from aggregate counts, never averaged from per-file ratios.

## Verification
Added unit coverage for a nonzero denominator and the zero-line case. Run `node --test scripts/loc-audit.test.mjs` and `pnpm loc:audit` in CI/local checkout. This GitHub authoring step did not execute tests.

## Interpretation
A high or low blank-line ratio does not establish maintainability, quality, productivity, or code health. Compare only reports using compatible counting policies. No project totals are asserted before a real audit run.

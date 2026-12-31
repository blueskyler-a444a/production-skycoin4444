# Sprint 414 — LOC category and language reconciliation

## Objective
Prove that the LOC report's overall totals reconcile with both its category totals and language totals. This prevents a report from presenting internally inconsistent counts.

## Implementation
- Add an exported `reconcileReport(report)` helper.
- Compare file count, physical lines, nonblank lines, and blank lines.
- Compare category aggregates to the overall total.
- Compare language aggregates to the overall total.
- Compare category aggregates directly to language aggregates.
- Include a machine-readable `reconciliation` result in the report with a boolean and explicit mismatch descriptions.
- Add tests for a real report generated from tracked audit files and for an intentionally mismatched total.

## Verification
Run:
```sh
node --test scripts/loc-audit.test.mjs
pnpm loc:audit -- --json
```
Confirm the JSON report contains `reconciliation.consistent: true` before using it as a baseline. This GitHub authoring session did not execute the test suite or audit.

## Safety and interpretation
- Reconciliation proves arithmetic consistency only; it does not prove the correctness of file selection or language classification.
- Do not publish LOC totals until the command has been run against the intended commit.
- No production services, databases, deployments, financial features, or token operations are changed.

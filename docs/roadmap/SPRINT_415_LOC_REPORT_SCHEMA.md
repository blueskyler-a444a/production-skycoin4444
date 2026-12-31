# Sprint 415 — Deterministic LOC report schema validation

## Objective
Validate the shape and invariants of the LOC report before it is returned or emitted as JSON.

## Implementation
- Add a dependency-free `validateReportSchema(report)` helper.
- Require schema version 2 and a nonempty counting-method description.
- Validate nonnegative safe-integer file and line counts.
- Validate blank/nonblank ratios as finite numbers from 0 through 1.
- Verify physical lines equal nonblank plus blank lines.
- Validate category, language, total, skipped, and reconciliation structures.
- Validate the report within `buildReport`; fail closed if generated output violates its schema.
- Add positive and malformed-report tests.

## Verification
Run:
```sh
node --test scripts/loc-audit.test.mjs
pnpm loc:audit -- --json
```
Inspect the generated JSON and confirm it passes schema validation. This GitHub authoring session did not execute the tests or audit.

## Scope and safety
- Validation checks report structure and basic arithmetic, not the correctness of tracked-file selection or language mapping.
- No production services, databases, deployments, token operations, wallet activation, or financial functionality are changed.

# Sprint 416 — LOC counting-policy fingerprint

## Objective
Make LOC reports traceable to the exact counting rules used, so future comparisons can detect policy drift.

## Implementation
- Export `buildCountingPolicy()` to describe the audit's tracked-file scope, line definition, text/binary handling, extension classifications, and exclusions.
- Sort set-derived policy entries to ensure stable serialization.
- Export `fingerprintCountingPolicy(policy)`, which returns a SHA-256 digest of the policy JSON.
- Include `countingPolicyFingerprint` in each report.
- Require the field to be a lowercase 64-character SHA-256 hex digest during schema validation.
- Add tests for deterministic output, policy-version sensitivity, and report inclusion.

## Comparison rule
A matching fingerprint is a necessary compatibility signal, not proof that two reports cover the same repository state. Comparisons must also record commit SHA and tool version. A changed fingerprint means historical totals should not be compared as if the counting policy were unchanged.

## Verification
Run:
```sh
node --test scripts/loc-audit.test.mjs
pnpm loc:audit -- --json
```
Confirm the report contains `countingPolicyFingerprint` and the schema validator accepts it. Tests were not executed in this GitHub authoring session.

## Safety
No production services, databases, deployments, token operations, wallet activation, spending, or financial settlement are changed.

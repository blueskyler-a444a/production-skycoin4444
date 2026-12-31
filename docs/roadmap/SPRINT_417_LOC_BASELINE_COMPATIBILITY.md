# Sprint 417 — Safe LOC baseline compatibility

## Objective
Prevent historical LOC comparisons when either report is malformed or the counting rules differ.

## Implementation
- Add `checkBaselineCompatibility(current, baseline)`.
- Validate both reports against the current report schema.
- Require matching schema versions and matching SHA-256 counting-policy fingerprints.
- Return an explicit compatibility boolean and reasons.
- Include commit identifiers when present; missing commit metadata does not silently establish provenance.

## Use
A comparison consumer must call this helper before computing deltas. If `compatible` is false, do not present the baseline as directly comparable. The caller may show the reason and request a new baseline under the current policy.

## Verification
Run:
```sh
node --test scripts/loc-audit.test.mjs
pnpm loc:audit -- --json
```
Tests were not executed in this GitHub authoring session.

## Limitations
Matching fingerprints and schemas are necessary compatibility checks, not proof that both reports were produced from trustworthy commits, identical Git settings, or the same repository scope. Review commit metadata and provenance separately.

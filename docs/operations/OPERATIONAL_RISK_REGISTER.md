# Sprint 521 — Operational risk register

**Status:** Proposed implementation; CI and independent review pending.

## Purpose

Track operational risks with a named owner, mitigation, likelihood and impact scores, and a scheduled review date. Scores are descriptive prioritization aids, not an objective certification of safety or readiness.

## Record rules

- Likelihood and impact are integer values from 1 to 5.
- Every risk has a unique ID, description, accountable owner, mitigation, review date, and status.
- Accepted risks require an explicit acceptance owner and timestamp.
- Closed risks require a reference to closure evidence.
- The validator checks structure only and does not decide whether acceptance is appropriate or evidence is sufficient.

## Validation

```sh
node --test scripts/risk-register.test.mjs
node scripts/risk-register.mjs ./risk-register.json
```

## Governance

Risk acceptance belongs to the designated accountable owner. Reassess risks when scope, dependencies, threat conditions, or controls change. Do not place secrets or sensitive raw evidence in the register. This register does not authorize production changes, deployments, financial operations, wallet activity, or token transactions.

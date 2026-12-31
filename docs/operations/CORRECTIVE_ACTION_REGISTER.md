# Sprint 519 — Corrective-action register

**Status:** Proposed implementation; CI and independent review pending.

## Purpose

Maintain a traceable list of corrective and preventive actions arising from incidents, audits, and release reviews. The register makes ownership, due dates, blockers, and verification evidence explicit.

## Record contract

Each register has a stable `registerId` and an `actions` array. Each action requires a unique ID, title, accountable owner, source reference, ISO calendar due date, and status.

Allowed statuses are `open`, `in_progress`, `blocked`, `done`, and `deferred`. A blocked action must explain its blocker. A done action must link verification evidence. The validator checks structure only; it cannot establish that evidence is authentic or that the underlying work is complete.

## Validation

Run:

```sh
node --test scripts/action-register.test.mjs
node scripts/action-register.mjs ./action-register.json
```

A non-zero exit code indicates invalid input or an inability to read the file.

## Operational guardrails

- Keep credentials, private keys, personal data, and raw sensitive logs out of the register.
- Use references to access-controlled evidence rather than copying sensitive evidence.
- Do not mark work done until a human owner has reviewed the verification evidence.
- This register does not authorize production changes, deployments, payments, wallet operations, or token activity.

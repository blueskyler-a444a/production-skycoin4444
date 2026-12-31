# Sprint 522 — Change-control records

**Status:** Proposed implementation; CI and independent review pending.

## Purpose

Make planned operational changes reviewable before execution. A record captures ownership, environment, risk level, maintenance window, implementation plan, rollback plan, validation plan, and approval decisions.

## Validation

```sh
node --test scripts/change-record.test.mjs
node scripts/change-record.mjs ./change.json
```

The validator checks metadata consistency only. It does not authenticate approvers, enforce separation of duties, check calendar conflicts, execute changes, or prove that evidence is genuine.

## Required operational controls

- Obtain approvals through the organization's authenticated change process.
- Confirm the target environment and maintenance window before execution.
- Verify backups and rollback readiness where applicable.
- Record implementation and post-change verification evidence.
- Stop and escalate if validation fails or the change exceeds approved scope.

A valid record is not permission to deploy. Production deployments, database migrations, payments, wallet operations, token issuance, and other high-impact changes require their own explicit authorization and safeguards.

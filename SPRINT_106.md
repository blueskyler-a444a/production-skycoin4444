# Sprint 106 — SkyTrade market-data foundation

**Status:** Kickoff / audit not yet completed  
**Branch:** `docs/sprint-106-kickoff`  
**Tracking:** [Issue #64](https://github.com/blueskyler-a444a/production-skycoin4444/issues/64)  
**Commercial objective:** Improve buyer confidence toward the $100,000 asking-price goal through verified functionality and evidence. This is a target, not an appraised value.

## Baseline at kickoff

- The repository README describes the product as development / early-access preparation, not a verified production financial service.
- Financial features and public PGP enrollment are documented as fail-closed pending implementation and independent review.
- The latest inspected `main` commit is `a9f2af2` (release integration PR #60).
- Open PRs #1, #2, #37, #50, #61, #62, and #63 were visible during kickoff review. Reconcile relevant changes before making overlapping edits.
- Existing commit messages reference a trading-center crypto hub. Actual routes, provider integration, and end-to-end behavior remain to be inspected before they are described as working.

## Sprint goals

1. Map the existing trading-center routes, components, API procedures, database schema, and tests.
2. Classify each capability as live, simulated, incomplete, or unavailable.
3. Verify market-data source attribution, timestamps, caching, stale-data behavior, rate limits, and secret handling.
4. Verify that any portfolio or paper-trading features use clear simulation labels and cannot move real funds.
5. Keep brokerage execution, custody, deposits, withdrawals, swaps, staking, token sales, and payouts out of scope.
6. Add focused regression tests and preserve test logs.
7. Update product and release documentation to reflect only verified behavior.

## Acceptance checklist

- [ ] Trading-center implementation map completed.
- [ ] Live / simulated / incomplete capability inventory published.
- [ ] Market-data provider and supported asset coverage documented.
- [ ] Provider errors, stale responses, and rate limits handled safely.
- [ ] No provider secrets exposed to client bundles or committed.
- [ ] Simulated balances and orders are clearly identified as demo data.
- [ ] Financial feature flags remain fail-closed.
- [ ] Focused tests, typecheck, lint, build, and applicable release gates pass.
- [ ] Evidence and remaining limitations recorded.

## Validation commands

Run in a clean environment and record actual output:

```bash
pnpm check
pnpm lint
pnpm test
pnpm test:static
pnpm build
pnpm release:gate
```

Run database integration and migration checks when schema changes are introduced.

## Kickoff update

This document records the sprint scope and baseline only. No trading functionality, tests, deployment, or production changes are claimed as completed by this kickoff update.

# Sprint 554 — Redact all email addresses in Sentry strings

**Status:** Implemented on branch; automated validation pending.

## Change
Sentry's shared string scrubber now redacts every email address in a short free-form string, rather than only the first match. The matcher is global and case-insensitive; replacement is performed directly to avoid stateful regular-expression test behavior.

## Regression coverage
A message containing three distinct addresses (including a plus-tag address) is asserted to contain only the redaction marker in each location.

## Validation
Run:
```sh
pnpm vitest run server/_core/sentry.test.ts
pnpm check
```
CI results are required before this sprint is marked verified. No production deployment is claimed.

## Scope
This narrows accidental personal-data exposure in Sentry event strings. It does not replace access controls, retention policy, or a broader privacy review.

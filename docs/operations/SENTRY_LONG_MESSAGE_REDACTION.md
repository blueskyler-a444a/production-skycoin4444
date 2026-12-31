# Sprint 555 — Redact email addresses in long Sentry strings

**Status:** Implemented; CI and review pending.

## Change
Remove the 320-character cutoff from free-form email redaction. Long exception messages and stack-related strings must not bypass the same PII filter applied to shorter messages.

## Regression coverage
A message longer than 320 characters containing an email address is scrubbed and asserted not to retain the original address.

## Validation
```sh
pnpm vitest run server/_core/sentry.test.ts
pnpm check
```
CI must pass before completion. No production deployment is claimed.

## Scope
Only email-address redaction behavior changes. Existing key-based filtering and bearer/JWT/PGP handling remain unchanged.

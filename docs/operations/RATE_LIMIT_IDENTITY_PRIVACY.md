# Sprint 527 — Rate-limit identity privacy

**Status:** Proposed implementation; CI and independent review pending.

## Change

Persistent rate-limit bucket keys now store a SHA-256 digest of the caller identity rather than the raw identity string. The service prefix remains visible to distinguish limiter families. The resulting key is bounded to the existing 191-character database column.

## Validation

```sh
pnpm vitest run server/_core/rate-limit-store.test.ts
```

Tests verify deterministic hashing, identity separation, bounded key length, and prefix validation.

## Compatibility note

Existing plaintext bucket rows will no longer match the hashed key format and will naturally expire only if the database cleanup policy removes them. This change does not delete historical rows or alter the database schema. Rate-limit counters begin under the new key format after deployment, so in-flight windows may reset.

## Privacy boundary

Hashing reduces direct exposure of IP addresses or other caller identifiers in this table. A hash is still pseudonymous data and must remain access-controlled; it is not anonymization.

No production deployment or database mutation is included.

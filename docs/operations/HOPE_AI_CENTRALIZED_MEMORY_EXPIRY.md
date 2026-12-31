# Sprint 780: centralize HOPE memory expiry checks

All in-process memory access paths now use the shared expiry predicate. This ensures malformed and future-dated timestamps are handled consistently by admission, reads, and presence checks, rather than only by the explicit pruning operation.

Regression coverage moves the clock backwards after a memory write and verifies the entry is expired before subsequent read/write access.

Verification required before merge: targeted Vitest suite, type-check, lint, production build, and CI.

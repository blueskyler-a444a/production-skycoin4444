Sprint 617 — Atomic Sky School reward credits

Behavior:
- A successful first-time quiz submission may award mastery rewards.
- A replay using the same Sprint 616 client request ID does not run badge or milestone reward logic again.
- Reward credits use a deterministic SHA-256 idempotency key derived from reward reason and reference.
- The idempotency reservation and ledger credit are written in one database transaction. The unique user/key index in the existing sky444t_idempotency table arbitrates concurrent requests.
- Duplicate-key races are reported as already awarded; unrelated database failures propagate and roll back the transaction.
- If durable database storage is unavailable, this path fails closed rather than claiming a durable reward.

Scope and limits:
This protects the Sky School reward-grant path. It does not make unrelated token transfers, marketplace activity, payouts, or all reward flows atomic. It does not enable financial features or represent SKY444T as cash or a transferable asset.

Verification:
Unit tests cover deterministic keys, concurrent duplicate reservation, duplicate error classification, and propagation of non-duplicate failures. CI and integration evidence must pass before this sprint is considered complete.

# Sprint 111 — Transactional repository contract

## Status
Design/documentation deliverable only. No repository implementation, database connection, migration, API route, UI, or feature activation is introduced by this sprint.

## Scope
Define a narrow persistence boundary for the fictional off-chain rewards points simulator. A future MySQL adapter must implement these operations atomically. The interface must not be imported by request handlers until the independent-connection tests, schema parity, authentication, privacy, and authorization gates have passed.

## Required repository operations
- Submit a pending activity using a server-derived account reference, server-owned activity policy, and idempotency key.
- Retrieve the existing event for an idempotency key without incrementing daily usage.
- Approve or reject a pending event with a server-authenticated reviewer reference and controlled reason code.
- Reverse an approved event at most once, using server-calculated negative points.
- Read a paginated, privacy-minimized history for one authenticated account.

## Transaction invariants
1. The event insert and daily-cap reservation are one transaction.
2. Idempotency uniqueness is resolved before daily usage is incremented.
3. Daily usage is serialized by locking the account/activity/UTC-day row.
4. A cap failure rolls back both the pending event and counter change.
5. Review locks the pending event and writes the immutable review plus state transition atomically.
6. Reversal locks the approved original and relies on a unique reversal reference to prevent duplicates.
7. Every retry is safe: a repeated idempotency key must not create another event or consume another daily slot.
8. A failed transaction leaves no partial event, usage increment, review, or reversal.

## Data and trust boundaries
- Account and reviewer references are opaque internal identifiers derived server-side.
- Never accept point amounts, role claims, account references, reviewer references, or status transitions as trusted client input.
- Activity codes, points, caps, and reason codes come from server-owned allowlists.
- Never store email addresses, names, PGP public keys, wallet addresses, or payment identifiers in the rewards ledger.
- Responses must omit internal database IDs and unrelated account data.

## Suggested TypeScript boundary (not wired)
```ts
export type RewardsEventStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "reversed";

export interface SubmitRewardsCommand {
  accountRef: string; // server-derived opaque reference
  activityCode: string; // server policy lookup required
  idempotencyKey: string;
}

export interface ReviewRewardsCommand {
  eventId: string;
  reviewerRef: string; // server-derived after admin authorization
  decision: "approve" | "reject";
  reasonCode: string; // server allowlist
}

export interface ReverseRewardsCommand {
  eventId: string;
  reviewerRef: string;
  reasonCode: string;
}

export interface RewardsHistoryQuery {
  accountRef: string;
  limit: number;
  cursor?: string;
}

export interface RewardsSimulationRepository {
  submit(command: SubmitRewardsCommand): Promise<unknown>;
  findByIdempotencyKey(key: string): Promise<unknown | null>;
  review(command: ReviewRewardsCommand): Promise<unknown>;
  reverse(command: ReverseRewardsCommand): Promise<unknown>;
  listHistory(query: RewardsHistoryQuery): Promise<unknown[]>;
}
```

The illustrative `unknown` return types are intentional: safe DTOs and error contracts must be designed alongside implementation, not guessed in this interface-only sprint. The interface is a design artifact, not production code.

## Acceptance checklist
- [ ] Submit and daily-cap reservation are documented as one transaction.
- [ ] Duplicate idempotency requests cannot consume daily usage twice.
- [ ] Review and reversal transitions are row-locked and atomic.
- [ ] Client-controlled identity, role, points, and status are rejected.
- [ ] History is account-scoped and privacy-minimized.
- [ ] No routes, UI, migrations, live database access, or deployment are added.
- [ ] Real MySQL behavior remains unverified until Sprint 112 disposable-database tests execute.

## Verification
No tests were run for this documentation-only sprint. No schema was applied. No production or staging systems were changed.

## Next dependency
Sprint 112: independent-connection race tests against a disposable loopback MySQL database with the dedicated test-database prefix.

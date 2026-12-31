# SKYCOIN4444 rewards — simulation specification

## Purpose

Define a test-only, off-chain points ledger for validating community activity rules before any product or token integration is considered. This document does not authorize real rewards, token transfers, payments, or financial services.

## Non-negotiable boundary

- Points are fictional test units with no cash value.
- Points are not SKY44 tokens and cannot be converted, redeemed, transferred, sold, or withdrawn.
- No wallet address, private key, seed phrase, or on-chain transaction is needed.
- No public token distribution or payout is implemented.
- Do not market simulated points as income, an investment, or a guaranteed reward.
- Keep financial feature flags disabled.

## Event model

Use an append-only event record. A correction creates a compensating reversal event; never silently edit a previously approved event.

| Field | Meaning |
|---|---|
| event_id | Unique immutable event identifier |
| idempotency_key | Stable key preventing duplicate credit |
| account_ref | Pseudonymous internal test account reference |
| activity_code | Allowlisted activity type |
| points_delta | Integer simulation points; positive or negative |
| status | pending, approved, rejected, or reversed |
| created_at | UTC timestamp |
| reviewed_at | UTC timestamp or empty |
| reviewer_ref | Pseudonymous reviewer identifier or empty |
| reason_code | Machine-readable reason for decision |

Do not place names, email addresses, phone numbers, or other direct identifiers in exported test fixtures.

## Processing rules

1. Accept only activity codes from a server-side allowlist.
2. Validate event payloads server-side; never trust client-submitted point totals.
3. Enforce idempotency on every event to prevent duplicate submissions.
4. Apply configurable per-activity and per-account daily caps.
5. Keep new events pending until validation and any required moderation are complete.
6. Reject suspicious, duplicate, manipulated, or out-of-policy events with a reason code.
7. Reverse incorrect approvals with a separate compensating event linked to the original.
8. Reconcile the ledger by account and activity before publishing any aggregate.
9. Record administrative actions in an audit trail with least-privilege access.

## Suggested initial test-only activity policy

These are fixture values for software testing only, not promises or a live rewards schedule.

| Activity code | Example points | Test cap |
|---|---:|---:|
| learning_lesson_complete | 10 | 3 per day |
| community_helpful_post | 5 | 5 per day |
| language_exchange_session | 15 | 2 per day |
| bug_report_accepted | 20 | 2 per day |

The policy must be versioned. Changes apply prospectively and must not silently rewrite historical events.

## Required test cases before implementation

- Duplicate idempotency key is credited once only.
- Unknown activity code is rejected.
- Client-supplied point amount is ignored or rejected.
- Daily cap is enforced across concurrent submissions.
- Pending and rejected events do not count in approved totals.
- Reversal offsets the original approved event exactly once.
- Audit trail records reviewer and reason for every moderation decision.
- Export contains only pseudonymous account references.
- Aggregates reconcile to the underlying approved events.

## Release gates

A future implementation requires a separate design and review for privacy, abuse prevention, data retention, account appeals, moderation, and operational ownership. Any proposal to connect points to SKY44, cash, purchases, or external value requires separate legal, security, and product approval. No such connection is part of this sprint.

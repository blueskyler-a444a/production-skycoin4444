# Sprint 565 — Idempotent HOPE conversation turns

## Implementation
- Added optional client turn IDs to the in-process HOPE conversation memory update.
- Repeated updates with the same non-empty turn ID are ignored, preventing duplicate user/assistant pairs when an upstream caller retries the same completed turn.
- Retained legacy behavior for callers that do not provide a turn ID.
- Added a detached memory snapshot helper so read-only consumers cannot mutate the live in-process arrays or message objects.
- Retained only the most recent 200 processed turn IDs per in-process conversation.

## Verification
- Added tests for duplicate turn suppression, legacy calls without IDs, and snapshot isolation.
- CI is the authoritative test result; this sprint is not complete until its PR workflow passes.

## Scope and limitations
- This is process-local memory, not durable database persistence. IDs are lost on process restart and are not a cross-instance idempotency guarantee.
- Callers must provide a stable turn ID for retries to be deduplicated.
- No production deployment or database change is included.

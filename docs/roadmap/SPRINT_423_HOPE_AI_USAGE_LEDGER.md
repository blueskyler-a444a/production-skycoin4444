# Sprint 423 — HOPE AI durable usage ledger

## Delivered in this change
- Adds append-only `hope_ai_usage_events` storage with a unique request ID and indexes for user/time and feature/time reporting.
- Adds a metered provider boundary that checks database availability before invoking the provider, records normalized token counts/provider/model/latency, and returns the generated answer only after the usage insert succeeds.
- Does not persist prompts, completions, API keys, provider response bodies, wallet identifiers, or payment data.
- Adds dependency-injected tests for successful metering, database preflight failure, ledger-write failure, and metadata validation.

## Safety and operational limits
- This is request-level usage recording, not quota enforcement, pricing, billing, or payment processing.
- The provider call may incur upstream cost if the database fails after generation but before the usage insert commits. The service withholds the answer and raises a ledger error; a later sprint should add reservation/idempotency semantics before public exposure.
- Migration `0058_hope_ai_usage_events` is authored only. It has not been applied to any database.
- The metered wrapper is an integration boundary; existing HOPE AI routes are not switched over in this sprint.
- Tests are authored but have not been executed in this environment.

# Sprints 422–521 — HOPE AI and ecosystem delivery sequence

This is an execution backlog, not evidence that these sprints have shipped. Each sprint must result in reviewed code, tests, and a separate pull request. A roadmap entry must never be represented as an implemented feature.

## Phase 1 — Provider foundation (422–431)
422 provider-independent adapter and normalized usage contract (implemented in its own PR).
423 provider health checks and explicit capability metadata.
424 bounded timeout, cancellation, and retry policy.
425 provider/model allowlist and configuration validation.
426 secrets and provider configuration preflight.
427 structured request correlation and redacted telemetry.
428 deterministic adapter contract test suite.
429 provider-specific error taxonomy and retry classification.
430 model capability registry and output-limit negotiation.
431 provider failover policy design with explicit opt-in and spend ceiling.

## Phase 2 — Usage ledger and budgets (432–441)
432 MySQL AI usage ledger schema.
433 immutable usage event repository.
434 transactional daily quota reservation.
435 global monthly spend circuit breaker.
436 idempotency key and duplicate-request protection.
437 provider token usage reconciliation.
438 pricing registry with effective dates and source provenance.
439 estimated-cost ledger and rounding policy.
440 admin-only budget status endpoint.
441 quota concurrency and rollback integration tests.

## Phase 3 — HOPE AI service boundary (442–451)
442 authenticated tRPC generation procedure.
443 Zod input schemas and strict size limits.
444 per-user rate limiting.
445 server-only provider routing integration.
446 request timeout and client disconnect handling.
447 response size and content validation.
448 safe error mapping with no secret leakage.
449 audit events without storing raw prompts by default.
450 feature flag default-off and fail-closed behavior.
451 release gate for provider, database, and budget configuration.

## Phase 4 — Privacy and retention (452–461)
452 data classification for prompts and completions.
453 explicit prompt retention settings.
454 opt-in conversation persistence.
455 user export and deletion path.
456 encryption-at-rest review and key management.
457 access controls for AI history.
458 redaction of credentials and sensitive patterns.
459 abuse and safety event logging.
460 privacy regression tests.
461 privacy threat model and release review.

## Phase 5 — Retrieval and SkySchool grounding (462–471)
462 lesson/document source registry.
463 chunk schema and deterministic chunk IDs.
464 text normalization and chunk-size policy.
465 ingestion pipeline for published lessons only.
466 access-control-aware retrieval filters.
467 keyword retrieval baseline.
468 embedding provider interface and feature flag.
469 citation metadata and source-span validation.
470 grounded answer prompt template and abstention rules.
471 retrieval evaluation set and regression tests.

## Phase 6 — Structured learning outputs (472–481)
472 study-plan schema.
473 quiz-generation schema and validation.
474 quiz grading rules with deterministic scoring.
475 summary schema and source links.
476 persistence repository for user learning artifacts.
477 ownership and visibility checks.
478 duplicate artifact idempotency.
479 export and deletion behavior.
480 learning workflow tRPC endpoints.
481 end-to-end tests with mocked providers.

## Phase 7 — Quality and evaluation (482–491)
482 fixed 25-prompt evaluation dataset.
483 tutoring rubric and expected evidence.
484 code-help rubric and safety cases.
485 financial-claim refusal tests.
486 citation correctness evaluator.
487 hallucination/unsupported-claim checks.
488 provider/model comparison harness.
489 prompt version registry.
490 CI evaluation threshold and drift report.
491 human review workflow for evaluation failures.

## Phase 8 — Operations and cost governance (492–501)
492 provider latency and error dashboards.
493 per-model token/cost metrics.
494 monthly budget alerts.
495 circuit-breaker operational runbook.
496 provider outage drill.
497 database outage behavior and queue policy.
498 backpressure and concurrency limits.
499 spend anomaly detection.
500 admin kill switch with audit trail.
501 production-readiness evidence checklist.

## Phase 9 — Wallet proof and testnet receipt (502–511)
502 confirm token address, chain ID, and source identity evidence.
503 SIWE/EIP-4361 nonce and domain binding design.
504 signature verification unit tests.
505 replay protection and nonce consumption.
506 wallet association privacy model.
507 lesson-completion receipt event design.
508 Sepolia-only RPC configuration and chain allowlist.
509 event confirmation and reorg handling.
510 testnet integration tests without real user funds.
511 testnet release review; no mainnet enablement.

## Phase 10 — Assurance and release (512–521)
512 threat model update for AI and wallet boundaries.
513 dependency and supply-chain review.
514 application security test suite.
515 database migration dry-run on disposable MySQL.
516 load test with provider mocks.
517 load test with explicit spend cap in isolated test account.
518 incident response and data deletion drill.
519 independent security review preparation.
520 release candidate evidence bundle.
521 go/no-go review; financial features remain disabled absent separate authorization.

## Global non-negotiable gates
- Never expose provider keys to React/Vite client code.
- Never make public HOPE AI available without authenticated identity, quota reservation, and a global budget circuit breaker.
- Store usage metadata rather than raw prompts unless retention is explicitly justified and user-visible.
- Treat provider costs as estimates until reconciled against provider billing.
- Keep learning, community, and messaging usable without a wallet.
- Keep wallet and token work on the explicitly verified testnet; no mainnet, liquidity, staking, swap, or payout actions in this program without separate approval.
- Every sprint must be implemented and verified individually. A planned sprint is not a shipped sprint.

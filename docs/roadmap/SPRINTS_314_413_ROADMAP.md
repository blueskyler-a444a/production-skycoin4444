# SKYCOIN4444 — Sprint Roadmap 314–413

## Operating rules
- Every sprint should produce a reviewable, scoped change with tests or explicit evidence gaps.
- Prefer small draft pull requests; do not auto-merge.
- Do not run production migrations, deploy, spend funds, activate live financial/token features, or alter production data without separate explicit authorization.
- Treat rewards as non-redeemable simulation points unless a separately reviewed legal, accounting, security, and operational design authorizes otherwise.
- Never claim a feature, test, deployment, audit, or user outcome is verified without recorded evidence.
- LOC and ratios are descriptive signals, not quality, productivity, valuation, or readiness scores.

## Phase 1 — Measurement integrity (314–323)
314. Add aggregate blank/nonblank line ratios to the LOC report.
315. Add category-level LOC ratio reconciliation tests.
316. Add deterministic JSON schema snapshot tests, excluding timestamp and commit.
317. Document line-ending, Unicode, and whitespace counting behavior.
318. Add configurable output path without changing default stdout behavior.
319. Add CSV export with stable column ordering.
320. Add machine-readable audit policy version and provenance fields.
321. Add changed-file LOC comparison utility for two Git refs.
322. Document baseline comparison rules and incomparable-policy warnings.
323. Review measurement limitations and publish a reproducibility checklist.

## Phase 2 — Architecture boundaries (324–333)
324. Inventory runtime entry points and service boundaries.
325. Map frontend-to-API call ownership.
326. Document tRPC router/module ownership.
327. Map database schema ownership by domain.
328. Identify circular imports and high-coupling modules.
329. Define dependency direction rules.
330. Add lightweight architecture boundary tests.
331. Document configuration ownership and startup sequence.
332. Inventory shared utilities and duplication candidates.
333. Publish an architecture decision record for the next refactor.

## Phase 3 — Test quality and verification (334–343)
334. Inventory test suites and current execution commands.
335. Separate unit, integration, contract, and end-to-end test evidence.
336. Add test discovery/report summary.
337. Identify untested critical business rules.
338. Add validation tests for API input boundaries.
339. Add authorization regression tests for protected procedures.
340. Add migration forward/rollback review checklist.
341. Define disposable integration database safety checks.
342. Add flaky-test tracking guidance.
343. Publish a verification matrix with known gaps.

## Phase 4 — Performance and resource efficiency (344–353)
344. Establish reproducible local performance smoke-test instructions.
345. Inventory large client bundles and route entry points.
346. Review image and asset delivery behavior.
347. Identify expensive database query patterns.
348. Add query timing instrumentation behind safe configuration.
349. Document pagination and bounded-list requirements.
350. Review cache correctness and invalidation boundaries.
351. Add resource limits to background job guidance.
352. Document performance budgets as proposals, not claims.
353. Publish a baseline plan requiring measured runtime evidence.

## Phase 5 — Secure development lifecycle (354–363)
354. Audit secret-handling documentation and examples.
355. Add automated secret-pattern scanning guidance.
356. Review dependency update and lockfile policy.
357. Document authentication threat model.
358. Review session and cookie security settings.
359. Add rate-limit coverage for sensitive endpoints.
360. Review CSRF/CORS and origin policy.
361. Document PGP authentication threat boundaries.
362. Add security review checklist for new API routes.
363. Publish a security findings register with severity and evidence.

## Phase 6 — Data lifecycle and privacy operations (364–373)
364. Inventory personal-data fields and storage locations.
365. Map data collection purpose to each field.
366. Document retention and deletion requirements.
367. Review logging for accidental sensitive-data exposure.
368. Add redaction helpers for application logs where appropriate.
369. Document export and account deletion workflows.
370. Review third-party data sharing and external integrations.
371. Define privacy incident response steps.
372. Add data-minimization review to feature templates.
373. Publish a data lifecycle register with unresolved questions.

## Phase 7 — User journeys and accessibility (374–383)
374. Map first-time visitor journey from landing page to first useful action.
375. Audit navigation labels and page purpose clarity.
376. Review responsive behavior on small screens.
377. Add keyboard navigation checks to critical flows.
378. Review contrast, focus visibility, and semantic headings.
379. Clarify authentication states and recovery guidance.
380. Review empty, loading, and error states.
381. Audit language/localization fallback behavior.
382. Document accessible component acceptance criteria.
383. Publish a first-user usability test plan.

## Phase 8 — Service reliability and operations (384–393)
384. Inventory production and staging service dependencies.
385. Document health/readiness endpoint semantics.
386. Review startup failure visibility and structured logs.
387. Define service ownership and escalation contacts.
388. Document backup and restore verification requirements.
389. Review database connection and pool limits.
390. Create incident severity and response templates.
391. Define deployment rollback criteria.
392. Document environment parity and drift checks.
393. Publish an operational readiness evidence matrix.

## Phase 9 — Ecosystem integration and governance (394–403)
394. Define shared identity boundaries across ecosystem modules.
395. Document HOPE AI data access and consent boundaries.
396. Define SkySchool content ownership and moderation.
397. Document SkyCommunity reporting and moderation flow.
398. Review SkyChat privacy and abuse-prevention controls.
399. Define SkyLive access and moderation requirements.
400. Document SkyGaming safety and reward boundaries.
401. Review SkyMarket catalog, seller, and transaction states.
402. Keep token prototype testnet-only with no real-value claims.
403. Publish an integration dependency map and governance register.

## Phase 10 — Independent validation and next-cycle planning (404–413)
404. Assemble source, test, and deployment evidence index.
405. Separate implemented, verified, experimental, planned, and blocked features.
406. Review external-facing claims against available evidence.
407. Create reproducible clean-checkout setup instructions.
408. Run a maintainer-led dependency and configuration review.
409. Prepare a third-party security review scope.
410. Prepare a user research and accessibility review scope.
411. Review unresolved high-risk issues and owners.
412. Create a prioritized, evidence-backed 100-sprint backlog.
413. Publish the next-cycle decision record and explicitly list remaining launch blockers.

## Sprint acceptance
A sprint is complete only when its scope, changed files, verification commands/results, limitations, and follow-up risks are recorded. Documentation-only work must say so. Unrun tests remain unverified. Production readiness must be based on runtime evidence and independent review, not repository feature presence.

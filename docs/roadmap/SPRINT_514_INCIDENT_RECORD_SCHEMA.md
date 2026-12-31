# Sprint 514 — Machine-readable incident records

## Scope
Introduces a dependency-free JSON incident-record validator and CLI. It checks incident identity, severity, lifecycle status, detection timestamp, summary, affected services, timeline events, resolution details for resolved/closed incidents, and optional follow-up action ownership and due dates.

## Files
- `scripts/incident-record.mjs` — exported validator and command-line interface.
- `scripts/incident-record.test.mjs` — Node built-in tests for valid records and malformed/missing fields.
- `docs/roadmap/SPRINTS_514_613_ROADMAP.md` — next 100-sprint plan.

## Run
```sh
node --test scripts/incident-record.test.mjs
node scripts/incident-record.mjs path/to/incident.json
```

Exit codes: 0 means the supplied record passes structural validation; 1 means validation errors; 2 means usage, file, or JSON parsing failure.

## Record fields
Required: `id`, `title`, `severity` (SEV1–SEV4), `status`, `detectedAt`, `summary`, `affectedServices`, and at least one `timeline` event with timestamp and action. Resolved/closed records also require `resolvedAt` and `resolutionSummary`. Optional follow-up actions require an action, owner, and due timestamp.

## Limitations
This validates structure only. It does not create incident tickets, send alerts, contact users, query Sentry or hosting systems, authenticate evidence, or establish that incident facts are true. It is not an incident severity decision engine. Teams must define severity thresholds, escalation owners, privacy-safe evidence handling, and communication approval separately.

## Verification
Tests were authored but not executed in this GitHub authoring session. No production systems or data were changed.

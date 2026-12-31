# Sprint 557 — Sentry URL credential redaction

## Implementation
- Redact URL query parameters whose names match the shared sensitive-key policy.
- Redact OAuth-style sensitive parameters in URL fragments.
- Remove embedded URL username/password credentials before event data is sent to Sentry.
- Preserve safe URL parameters and ordinary URL fragments.

## Regression coverage
- Reset tokens and API keys in query strings.
- Access tokens in URL fragments.
- Safe campaign/state parameters remain available for debugging.
- Embedded URL credentials are removed.

## Validation
Run:
```sh
pnpm vitest run server/_core/sentry.test.ts
pnpm check
pnpm lint
```

CI must pass before this sprint is considered verified. This change only sanitizes captured event data; it does not enable Sentry or change DSN configuration.

# Sprint 556 — Sentry Error and cause sanitization

## Change
- Normalize native `Error` instances before recursively scrubbing them.
- Include non-enumerable `message`, `stack`, and `cause` fields so nested exception details cannot bypass the shared sanitizer.
- Include `AggregateError.errors` and enumerable custom properties, applying the existing sensitive-key and free-form email filters recursively.

## Regression coverage
- Error message and stack containing an email address.
- Nested Error cause containing an email address.
- Custom sensitive property (API token) and free-form context.
- AggregateError member errors.

## Validation
Run:
```sh
pnpm vitest run server/_core/sentry.test.ts
pnpm check
pnpm lint
```

CI must pass before this sprint is considered verified. This change does not enable Sentry or alter DSN configuration.

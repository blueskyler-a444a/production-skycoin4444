# Sprint 558 — Sentry header collection normalization

## Implementation
- Normalize native Fetch `Headers` instances into key/value records before recursive scrubbing.
- Normalize tuple-based header collections.
- Normalize Node-style alternating `rawHeaders` arrays.
- Apply the existing sensitive-header key policy recursively while preserving safe diagnostic headers.

## Regression coverage
- Authorization and API-key values in a native `Headers` instance.
- Cookie values in tuple-based header collections.
- Authorization values in Node-style raw header arrays.
- Safe trace and request identifiers remain available.

## Validation
Run:
```sh
pnpm vitest run server/_core/sentry.test.ts
pnpm check
pnpm lint
```

CI must pass before this sprint is considered verified. This change only normalizes event data before the existing scrubber; it does not enable Sentry or change DSN configuration.

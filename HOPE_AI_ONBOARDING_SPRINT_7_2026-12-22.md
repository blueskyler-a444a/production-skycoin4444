# HOPE AI Onboarding & Endpoint Hardening — Sprint 7

## Delivered

- Added five guided first-use prompts: build, learn, business planning, creative work, and reflection. Selecting one fills the composer and focuses it; it does not send automatically.
- Added visible chat failure feedback and restores the last failed user message to the composer so it can be edited or retried.
- Added server-side validation for HOPE chat: non-empty message capped at 8,000 characters, at most 10 history entries, each history message capped at 8,000 characters, allow-listed response tones, and strict signal fields.
- Changed Gray Area analysis to authenticated-only and bounded its message, session, count, time, and topic-history inputs. Removed unused timing/behavior fields from its accepted input schema.
- Added regression tests and included them in the release-gate and preflight test scripts.

## Security and product notes

- HOPE chat remains a public tRPC procedure for compatibility with the floating companion and unauthenticated entry points. The HTTP tRPC layer already applies a shared API limiter (300 requests/minute per its current Express configuration); this sprint did not add a HOPE-specific quota or distributed rate limiter.
- Gray Area now requires authentication. The primary HOPE AI page already requires a signed-in user to send messages.
- Validation limits reduce oversized payload exposure but do not replace provider-level spend controls, abuse monitoring, or distributed quotas.

## Verification

- `node --test scripts/hope-ai-onboarding.test.mjs scripts/hope-ai-privacy.test.mjs scripts/env-utils.test.mjs scripts/pgp-expiry-guard.test.mjs scripts/charity-safety.test.mjs scripts/release-gate.test.mjs scripts/preflight.test.mjs`: 35/35 passed.
- TS/TSX syntax transpilation: performed separately for changed client and server files.
- Full application typecheck/build, browser E2E, live database verification, and provider integration tests remain unverified because project dependencies/staging services are not installed/configured in this workspace.

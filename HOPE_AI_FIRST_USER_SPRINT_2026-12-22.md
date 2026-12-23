# HOPE AI First-User Experience — Sprint 6 (2026-12-22)

## Delivered

- Removed collection and transmission of keystroke cadence and backspace-rate telemetry from the HOPE AI page.
- Gray Area analysis now runs only after the user explicitly opens the Gray Area panel; the default chat send no longer submits a second copy of the message to that analyzer.
- Replaced inaccurate "all analysis is local / never stored or shared" language with a clear notice that messages are sent to the service and signed-in chat history may be saved.
- Added a plain-language limitation notice: AI-generated responses can be inaccurate; HOPE AI is not therapy, medical care, financial advice, or an emergency service.
- Removed unsupported "22 analyzers active" presentation and unsupported Voice AI / AI Agents mode labels from this page.
- Connected the remaining response-style presets to actual supported tone overrides (for example Education → Mentor, Coach → Hype, Research → Clinical).
- Labeled the displayed emotional state as an AI estimate, not a diagnosis.
- Added a current-session saved-chat clear control for authenticated users.
- Added four regression tests covering telemetry removal, opt-in Gray Area behavior, working tone presets, and privacy/limitations disclosures.

## Verification

- `node --test scripts/hope-ai-privacy.test.mjs scripts/env-utils.test.mjs scripts/pgp-expiry-guard.test.mjs scripts/charity-safety.test.mjs scripts/release-gate.test.mjs scripts/preflight.test.mjs`: 31/31 passed.
- TypeScript application check and Vite production build were not run successfully because project dependencies are not installed in this working environment.
- No live database or browser end-to-end test was performed.

## Remaining risks / next steps

- Verify chat retention, deletion, and privacy policy behavior end-to-end against the production database and actual policy.
- Add rate limiting and abuse controls to public HOPE AI endpoints before exposing anonymous access.
- Review the Gray Area scoring logic with domain experts; do not market its scores as diagnoses or validated risk assessments.
- Run a clean frozen-lockfile install, `pnpm check`, full tests, and production build when package-manager/network access is available.
- Keep the existing PGP registration and financial-feature release gates disabled until their separate security and operational requirements are met.

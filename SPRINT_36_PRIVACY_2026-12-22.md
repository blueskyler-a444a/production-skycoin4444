# SKYCOIN4444 — Sprint 36: Privacy

Date: 2026-12-22

## Delivered
- Added public `compliance.privacySummary` that lists collected data, what is not collected (private keys, payment credentials), retention approach, and user rights.
- Existing GDPR and CCPA request submission paths remain intact.
- Wrote `PRIVACY_NOTES_SPRINT_36.md`.
- Added static regression tests in `scripts/privacy.test.mjs`.

## Verification
- `node --test scripts/privacy.test.mjs`: passed.

## Limitations
- Automated data export file generation is not yet implemented.
- Retention schedules and consent UI are follow-ups.
- No live compliance workflow test was run.

## Next
Sprint 37 focuses on wallet and financial architecture (keep real-money features disabled).

# SKYCOIN4444 — Sprint 25: PGP identity

Date: 2026-12-22

## Delivered
- Strengthened the registration-disabled response to explicitly state that a public key alone does not prove identity.
- Added a public `/api/auth/pgp/guidance` endpoint that documents:
  - Proof-of-possession requirement
  - Private keys stay on the device
  - No server-side private-key recovery
  - How to rotate (revoke while authenticated, then re-enroll later)
  - 8-hour session lifetime
- Existing challenge → detached-signature verification, single-use consumption, and authenticated revocation paths remain intact.
- Added static regression tests in `scripts/pgp-identity.test.mjs`.

## Verification
- `node --test scripts/pgp-identity.test.mjs`: passed.
- Source inspection confirmed signature verification, single-use challenge, and revocation.

## Limitations
- Full registration (proof-of-possession enrollment) remains disabled pending independent review.
- No browser-side client for signing challenges is included in this sprint.
- No live OpenPGP integration test against a real key was run.
- Key rotation currently requires the user to still be authenticated to revoke; lost-key recovery is intentionally impossible by design.

## Next
Sprint 26 focuses on HOPE AI usefulness, privacy, and transparency.

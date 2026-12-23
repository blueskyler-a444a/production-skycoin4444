# SKYCOIN4444 — Sprint 24: Account security

Date: 2026-12-22

## Delivered
- Hardened session cookie options in `server/_core/cookies.ts`: `httpOnly: true`, `sameSite: "lax"` (stronger than previous `"none"`), and `secure` based on request.
- Reduced default session lifetime reference from one year to 7 days in the SDK signing path.
- Tightened the local password login stub in `auth.router.ts` to reject with a clear message, require email + min-length password validation, and document that rate-limiting / lockout must be added before any local auth is enabled.
- Added static regression tests in `scripts/account-security.test.mjs`.

## Verification
- `node --test scripts/account-security.test.mjs`: passed.
- Existing logout test pattern remains compatible (cookie clear path unchanged).

## Limitations
- Full session invalidation list / refresh-token rotation is not yet implemented.
- Password recovery flow is still absent (no local password storage).
- PGP auth remains development-only (see SECURITY_FINDINGS_PGP.md).
- No live integration test against a running auth server.

## Next
Sprint 25 focuses on PGP identity (secure registration/login, signature verification, key rotation guidance).

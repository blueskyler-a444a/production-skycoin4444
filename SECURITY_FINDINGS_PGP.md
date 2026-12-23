# PGP Authentication — Current Engineering Findings

**Status: development-only; public registration is hard-disabled in code and is not approved for production onboarding.**

The repository contains server routes for PGP registration, challenge issuance, detached-signature verification, revocation, and logout, plus a database migration. This is a useful foundation, but it is not yet a complete, independently usable login product.

## Blocking findings

1. **Registration does not prove possession of the private key.** `/api/auth/pgp/register` accepts a public key and immediately creates an account. A short-lived registration challenge and detached-signature proof are not implemented. Registration now returns HTTP 503 unconditionally; no environment variable can enable it. Add the complete proof flow and consume the challenge atomically before considering re-enablement.
2. **No browser-side signing flow is present.** Build a user-facing register/login screen that creates/imports a key locally, signs the exact challenge locally, and never sends private key material to the server.
3. **Recovery and key rotation are incomplete.** Define a safe recovery policy. A lost private key must not be recoverable by support staff. Add a multi-key or separately authenticated rotation process before enabling account recovery.
4. **Concurrency semantics need verification.** Confirm the database driver’s affected-row result and challenge-consumption behavior under concurrent requests. Add integration tests proving one and only one successful verification.
5. **Operational controls need testing.** Verify CSRF/origin protections, session cookie attributes, proxy configuration, rate limits across multiple app instances, challenge cleanup, audit logging, and alerting.

## Required tests

- Invalid, expired, revoked, malformed, and unsupported public keys are rejected.
- Registration fails without a valid proof-of-possession signature.
- Login succeeds only for a valid signature over the exact challenge.
- Expired and already-consumed challenges fail.
- Two concurrent verification attempts result in exactly one session.
- A revoked key cannot log in.
- Private key text never appears in API requests, logs, database records, or analytics.
- Key rotation and recovery paths are tested before production use.

## User safety requirements

- Generate/import keys on the user's device only.
- Never request a private key, passphrase, seed phrase, or recovery secret in a support chat or web form.
- Display the fingerprint and encourage users to verify it out of band.
- Explain that loss of the private key can mean permanent account loss unless a separately designed recovery mechanism exists.

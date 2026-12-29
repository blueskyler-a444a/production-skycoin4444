# PGP Authentication — Current Engineering Findings

**Status: signed-challenge login and gated registration are implemented. Production keeps `ENABLE_PGP_REGISTRATION=false` by default. Independent review is still required before treating this as a production identity system.**

The repository now issues short-lived registration and login challenges, verifies OpenPGP detached signatures, and includes a browser flow that signs locally. A public key alone still never creates an account.

## Remaining findings

1. **Registration is gated, not independently reviewed.** `/api/auth/pgp/register/challenge` and `/api/auth/pgp/register` require `ENABLE_PGP_REGISTRATION=true` or `PGP_REGISTRATION_ENABLED=true`. Production templates keep both flags false. Staging may enable the flag after operator review.
2. **Recovery and key rotation are incomplete.** A lost private key must not be recoverable by support staff. Email-token recovery can enroll a new browser-generated key; it cannot restore the old private key. Multi-key rotation is still required before production recovery claims.
3. **Concurrency semantics need live verification.** Challenge consumption uses a conditional update. Concurrent verification should still be proven against the deployed MySQL instance.
4. **Operational controls need testing.** CSRF/origin protections, session cookie attributes, proxy configuration, rate limits across multiple app instances, challenge cleanup, audit logging, and alerting still need a live review.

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

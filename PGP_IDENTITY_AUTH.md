# SKYCOIN4444 PGP identity authentication

This project now includes the first server-side implementation of independent PGP-key authentication. It is a conventional cryptographic proof-of-possession flow, not a privacy guarantee and not a substitute for a security audit.

## What it does

- The registration API currently returns HTTP 503 unconditionally. It does not register a username or key. Public enrollment stays disabled until the server verifies a short-lived registration challenge signed by the corresponding private key, a browser-side signing flow exists, and independent review is complete.
- Stores only the public key and its uppercase fingerprint. Private keys must remain on the member's own device.
- Issues a random, five-minute, single-use challenge bound to the registered identity.
- Verifies an OpenPGP detached signature over the exact challenge text.
- Consumes the challenge before issuing an eight-hour HttpOnly session cookie.
- Rejects revoked keys and reused/expired challenges; rate limits the endpoints.

## API

### Register

`POST /api/auth/pgp/register`

```json
{"username":"sky_user","publicKey":"-----BEGIN PGP PUBLIC KEY BLOCK-----\\n..."}
```

### Request a challenge

`POST /api/auth/pgp/challenge`

```json
{"fingerprint":"YOUR_UPPERCASE_KEY_FINGERPRINT"}
```

The response contains `challengeId`, the exact `challenge` string and `expiresAt`.

### Verify

`POST /api/auth/pgp/verify`

```json
{"challengeId":"UUID_FROM_CHALLENGE","signature":"-----BEGIN PGP SIGNATURE-----\\n..."}
```

The signature must be a detached OpenPGP signature over the exact challenge string, UTF-8 encoded. The client should use a local OpenPGP implementation to sign; never transmit the private key or its passphrase.

### Revoke the current key (authenticated session required)

`POST /api/auth/pgp/revoke`

This permanently disables the active key for that account. A production user interface should require explicit confirmation and provide a reviewed key-rotation/recovery process before revocation.

### Logout

`POST /api/auth/pgp/logout`

## Database migration

Run the included `drizzle/0008_pgp_identity_auth.sql` against the configured MySQL database before enabling PGP registration. Keep schema migration backups and verify the target database first.

## Operational/security requirements before public launch

1. Rotate any credentials that were ever present in shared archives; set a new random `JWT_SECRET` of at least 32 bytes and keep secrets in the deployment secret manager.
2. Serve only over HTTPS. Configure trusted proxy settings correctly; do not expose the app directly behind an untrusted proxy.
3. Add automated tests for registration, malformed keys, expired keys, invalid signatures, replay races, revoked keys, and cookie behavior.
4. Implement a user-facing browser flow that signs challenges locally, plus key revocation/replacement and carefully designed recovery. Recovery must not silently bypass key possession.
5. Add CSRF protection/origin checks to cookie-authenticated state-changing endpoints and review SameSite behavior against the final domain topology.
6. Use persistent/shared rate limiting for multi-instance deployments, scheduled cleanup of expired challenge rows, security monitoring, backups, and incident response.
7. Conduct an independent application and cryptography review before using this for financial accounts or storing material value.

PGP login authenticates possession of a key; it does not make users anonymous, encrypt platform content end-to-end, or prove a user's real-world identity. A lost private key cannot be recovered by the platform.

# Production Deployment

See [LAUNCH_READINESS.md](./LAUNCH_READINESS.md) for the honest launch status, setup sequence, required external services, and release gates.

No API keys, database URLs, passwords, JWT secrets, wallet seeds, or cloud credentials belong in source control. Configure secrets through your hosting provider's secret manager or an untracked `.env` file. All credentials present in the originally supplied archive must be considered compromised and rotated.

The included Dockerfile and Compose configuration are a deployment starting point, not a security certification. The current application uses Manus OAuth; a valid app registration and production OAuth configuration are required. Verify the application, migrations, integrations, and security controls in a staging environment before enabling public traffic or payments.


## Independent PGP authentication (new)

Before enabling PGP account creation, apply `drizzle/0008_pgp_identity_auth.sql` to the configured MySQL database. The API routes are documented in `PGP_IDENTITY_AUTH.md`. The runtime now depends on `openpgp`; refresh and commit `pnpm-lock.yaml` with `pnpm install --lockfile-only` in a network-enabled build environment before using frozen-lockfile CI. Do not launch the PGP login flow publicly until a browser-side signing UI, CSRF/origin controls, tests, and independent security review are complete.

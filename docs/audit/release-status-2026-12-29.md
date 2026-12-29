# Release status — 29 December 2026

Fresh PASS/FAIL report against `RELEASE_EVIDENCE_REGISTER.md` and `LAUNCH_READINESS.md`.  
Audited `main` `7096bd6` plus live hosts. Historical December 22–23 notes are not current evidence.

| Item | Result | Evidence |
|---|---|---|
| `/`, `/pgp-login`, `/login`, `/register`, `/vote`, `/roulette`, `/casino` return 200 | **PASS** | Live GET on staging and production, 2026-12-29. `/vote` is the SPA shell; `main` has no `/vote` route. |
| `robots.txt` text/plain, `sitemap.xml` XML | **PASS** | Live content-type checks. |
| `/api/auth/status` email + PGP | **PASS on production**, **FAIL on staging** | Production methods `email`,`pgp`. Staging methods `pgp` only; email login disabled. |
| `pgpRegistrationEnabled` | **TRUE on both live hosts** | `/api/auth/status` and `/api/health`. CI still sets the flag false. |
| PGP challenge empty body timeout | **PASS** (no timeout) | POST `/api/auth/pgp/challenge` `{}` → 400 in <400 ms. |
| PGP registration 503 | **RESOLVED on live hosts** | Registration flag is true; 503 is no longer the live default. Independent review still required. |
| `/pgp-login` 404 | **RESOLVED** | Route exists in `client/src/App.tsx`; live 200. |
| Header/signup OAuth-only | **RESOLVED** | `LoginHub` offers Email and PGP. Legacy OAuth routes return 410 (`server/_core/oauth.ts`). |
| Missing PGP identity migration | **RESOLVED** | Clean migrate created `pgp_identities`, `pgp_login_challenges`, `pgp_registration_challenges`. |
| Signed-challenge register + login e2e | **PASS locally** | `server/sprint104-foundation.test.ts` with a generated key. Live register **UNVERIFIED**. |
| PGP recovery | **PASS locally** | Email token + new key on this branch. Private keys stay in the test process, never posted. |
| `scripts/ci-workflow.test.mjs` invalid regex | **RESOLVED** | File parses; current regexes are valid. |
| CI runs tests, typecheck, build | **PASS** | Run 52461127350: release-gate, static, Vitest, `pnpm check`, lint, build, bundle budget all succeeded. |
| 126/127 count | **RESOLVED / obsolete** | Current release-gate is 346 tests, 315 pass, 31 skipped, 0 fail. Not 127. After this branch, Vitest is 4777/4777. |
| Main CI `verify` | **PASS** | [52461127350](https://github.com/blueskyler-a444a/production-skycoin4444/actions/runs/52461127350) success on `7096bd6`. |
| Manus runtime in production HTML | **PASS** | Live HTML has no `manus-runtime`. CI html 3641 bytes. |
| `vite-plugin-manus-runtime` | **REMOVED on this branch** | Was still used for non-production Vite builds. |
| Other Manus services | **PARTIAL** | Staging object storage backend is `forge`. Production is `s3`. OAuth login is 410. Forge LLM env vars remain set. |
| SkyPulse / refresh jobs | **PARTIAL** | Scheduler starts with the server (`server/_core/index.ts`). Production has `ENABLE_SKYPULSE_AUTOPOST`. Actual posting **UNVERIFIED**. |
| Migrations from zero | **PASS on MySQL/MariaDB** | Local clean MariaDB migrate succeeded. CI applies MariaDB migrations. **Postgres was not used** because the product database is MySQL. |
| Backup restore | **PASS locally**, **FAIL operationally** | Local drill restored 366 tables. Railway staging and production MySQL: 0 backups, no schedule. |
| Failed deploy recovery | **UNVERIFIED** | Recent deploys are SUCCESS/REMOVED. Rollback is available. No failed-deploy drill was run. |
| Simulated marketplace/notification transactions | **FAIL before this branch** | Notification center marked email/push/SMS delivered without sending. Marketplace checkout exists; `/admin-orders` is unpublished. |
| CSRF/origin protection | **PARTIAL** | Guard blocks foreign Origin. This branch rejects missing Origin/Referer in production. |
| Multi-instance rate limiting | **FAIL before this branch** | `express-rate-limit` default memory store. Railway has no Redis. This branch adds MySQL `rate_limit_windows`. |
| Financial features disabled | **FAIL on live hosts** | Both `/api/health` responses reported `financialFeaturesEnabled: true`. Code and `.env.example` still default false. Owner must turn the live flag off. |
| Wallet labeled experimental | **PASS in repo docs** | README and shop copy label SKY444T as $0-value / experimental. |
| Secret scanning | **ADDED on this branch** | gitleaks over full history. Current tree clean after fixture allowlist. Historical placeholder curl/2FA examples ignored. |
| Credential rotation | **OWNER ACTION** | See `docs/ops/credential-rotation-checklist.md`. |

## Owner actions (not done by this agent)

1. Rotate DB password, OpenAI key, Stripe test keys, Git/AWS credentials, and the Resend key pasted in chat.
2. Set `ENABLE_FINANCIAL_FEATURES=false` on staging and production.
3. Enable MySQL backups without upgrading the paid plan unless the owner chooses to.
4. Decide whether public PGP registration should stay enabled before independent review.
5. Configure staging email login if staging should match production.

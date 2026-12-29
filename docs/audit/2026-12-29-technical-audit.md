# SKYCOIN4444 technical audit — 29 December 2026

**Commit audited:** `7096bd63b0b9e5cea84a9ddb9f893b68638ce708` (`main`, Sprint 93).  
**This branch:** foundation work on top of that commit.  
**Rule:** scores are 1–10 from code, CI, Railway inventory, and live HTTP checks. Anything not executed is marked **UNVERIFIED**.

## Architecture (actual, not assumed)

| Claim | Evidence | Verdict |
|---|---|---|
| React / TypeScript / Node / tRPC | `package.json`, `client/`, `server/_core/index.ts` | Confirmed |
| Drizzle ORM | `drizzle.config.ts` dialect `mysql` | Confirmed |
| Postgres on Railway | Railway staging and production both run **MySQL 9** with a 500 MB volume. CI uses MariaDB 10.11. `DATABASE_URL` examples are `mysql://`. | **False.** The live database is MySQL. |
| Staging | Project `29553bc3-3c0a-4da8-a820-394ba2fc0733`, `https://staging.skycoin4444.com` | Confirmed |
| Production | Project `ea0243f1-35e3-4494-a3cc-c75cfa0b8f60`, `https://skycoin4444.com` | Confirmed |

Service boundaries are weak: `server/routers.ts` is a multi-thousand-line monolith that imports many “engine” modules. Several engines keep in-memory Maps even when a DB table exists.

## Live checks (2026-12-29 ~06:09 UTC)

Verified on staging and production:

- `/`, `/pgp-login`, `/login`, `/register`, `/signup`, `/vote`, `/roulette`, `/casino` returned HTTP 200 HTML (SPA shell).
- `/robots.txt` is `text/plain`; `/sitemap.xml` is XML.
- Production `/api/auth/status`: `methods: ["email","pgp"]`, `pgpRegistrationEnabled: true`, email provider configured.
- Staging `/api/auth/status`: `methods: ["pgp"]` only, `emailLoginEnabled: false`, `pgpRegistrationEnabled: true`.
- `POST /api/auth/pgp/challenge` with `{}` returned **400** in ~189–320 ms (`Invalid PGP fingerprint.`). No timeout.
- `/api/health` on both hosts: `status: ok`, database healthy, **`financialFeaturesEnabled: true`**, `pgpRegistrationEnabled: true`.
- Production object storage backend `s3`. Staging backend `forge`.
- GitHub CI `verify` for `7096bd6`: [run 52461127350](https://github.com/blueskyler-a444a/production-skycoin4444/actions/runs/52461127350) **success**.

`/vote` returning 200 is the SPA fallback. Current `main` has no `/vote` route in `client/src/App.tsx` (voting work is open PR #46).

## Module scores

| Module | Score | What exists | What works | Broken / missing |
|---|---|---|---|---|
| Auth / PGP / email | 7 | Signed-challenge register/login, decrypt-a-code, email login (`server/_core/pgp-auth.ts`, `email-auth.ts`) | Local e2e on this branch: generated key register + login + email recovery. Live challenge endpoint is fast. Private keys rejected if sent (`pgp-crypto.ts`). | Production PGP registration is enabled without independent review. Staging email login is off. Recovery previously undocumented as complete; this branch adds email-token recovery. |
| HOPE AI | 6 | `/hope-ai`, guest trial (`server/hope-ai-guest-trial.ts`), shared LLM client | Guest trial UI exists. CI tests cover privacy/onboarding scripts. | Guest trial counter is in-memory. Cost controls and live provider quality **UNVERIFIED** on this pass. |
| Notifications | 3 before / 7 after this branch | At least five paths: `notifications` table (`isRead`), `growth_notifications` (`readAt`), in-memory `notification-system.ts`, in-memory `notificationPipeline`, `notification_intelligence` with raw SQL | Bell reads growth inbox. | Competing stores, simulated email/push/SMS in `notification-center.ts`, swallowed persist errors. This branch consolidates writes onto `notifications` with `readAt`. |
| Shop / orders | 6 | Super Shop cart/checkout (`server/shop-checkout-*.ts`), Stripe TEST webhook | Checkout pages exist. `/admin-orders` is an honest unpublished preview. Express webhook verifies Stripe signatures when configured. | Live Stripe TEST checkout **UNVERIFIED**. `payments.createStripeCheckout` returns a mock URL if Stripe throws (`server/routers.ts`). tRPC `payments.stripeWebhook` returns `{ received: true }` on catch. `server/stripe-webhooks.ts` still has a placeholder signature check. |
| Casino / games | 7 | Guest Blackjack, Roulette, Crash, lobby | Routes exist; guest play is designed fail-closed for real money. | Browser guest play **UNVERIFIED** this pass beyond route 200. |
| Feed | 6 | `/feed` composer | Page exists. | Open PR #49 may change feed. Live post **UNVERIFIED**. |
| Messaging | 5 | Messages pages and stores | Routes exist. | `dm.editMessage` deletes the row and returns the new text without re-inserting (`server/routers.ts`). Open PR #42. Multi-instance delivery **UNVERIFIED**. |
| Voting | 3 | Charity vote links to `/vote`; `governance` engine keeps proposals in a Map | HTTP 200 SPA only. | No `/vote` route on current `main`. `wave3Governance.vote` always returns `{ success: true }` with empty proposal lists. |
| Crypto | 4 | Market pages, price feed | Health/docs say external prices. | Token claims remain experimental. |
| Wallet / SKY444T | 3 | Wallet routes, sandbox credits | README labels experimental. Transfers fail closed when the financial flag is false. | If the flag is true, `wallet.send` invents a `txHash` (`server/routers.ts`) rather than broadcasting a chain transaction. Live flag currently enables financial features. |
| Sky School | 6 | School pages and stores | Integrity scripts exist. | End-to-end lesson completion **UNVERIFIED**. |
| Admin | 6 | `/admin`, PGP-only admin procedure | Admin role requires `loginMethod === "pgp"`. | `/admin-orders` unpublished. |

## Cross-cutting scores

| Area | Score | Evidence |
|---|---|---|
| Service architecture | 4 | Monolith router; duplicate notification and rate-limit implementations. |
| Validation / errors | 5 before / 6 after | REST used `{ error }` only. tRPC used default shape. This branch adds `{ error, code }` and tRPC `apiCode`. Not every route migrated. |
| Tests | 8 | Before this branch, CI on `7096bd6`: release-gate 346 (315 pass, 31 skip), static 499 (451 pass, 48 skip), Vitest **4769/4769** in 104 files. After this branch, locally: Vitest **4777/4777** in 106 files, release-gate 346/315/31, static 500 (452 pass, 48 skip). |
| Migrations | 6 | Clean MariaDB migrate from zero succeeded locally (41 journal rows before this branch). Journal is out of numeric order (`0049`, `0048`, then `0044`). SQL files 0039–0043 and 0045–0047 are absent. **Not Postgres.** |
| Backups | 3 | Scripts exist (`scripts/db-backup-restore-drill.sh`). Local restore drill passed (366 tables). Railway MySQL: **0 backups, no schedule** on staging and production. |
| Deploy | 6 | Docker image, Railway auto-deploy from `main`. `railway.toml` starts `node dist/index.js` and healthchecks `/api/ready`. The container does **not** migrate on start; migrations are a separate `pnpm db:migrate` / `node dist/migrate.js` step. Rollback is available on recent SUCCESS deployments. Failed-deploy drill **UNVERIFIED**. |
| Security | 5 | CSRF origin guard exists but previously allowed missing Origin/Referer. Rate limits were in-memory. Admin is PGP-only. Financial features are enabled on live hosts. |
| Manus leftovers | 5 | Production HTML no longer inlines Manus runtime (CI `htmlBytes` 3641). `vite-plugin-manus-runtime` was still a dependency and used in **dev** builds. Staging storage backend is still `forge`. SDK still contains Manus OAuth client code; login routes return 410. |

## Test counts before this branch

From GitHub CI run 52461127350 on `7096bd6`:

| Suite | Count |
|---|---|
| `pnpm release:gate:test` | 346 tests, 315 pass, 31 skipped, 0 fail |
| `pnpm test:static` | 499 tests, 451 pass, 48 skipped, 0 fail |
| `pnpm test` (Vitest) | 4769 passed / 4769, 104 files |

The old **126/127** figure in `RELEASE_EVIDENCE_REGISTER.md` is historical (December 23). It is no longer the current gate.

## Prioritized fix list

1. Owner: set `ENABLE_FINANCIAL_FEATURES=false` on staging and production until legal/security review.
2. Owner: rotate DB password, OpenAI key, Stripe test keys, Git/AWS keys, and the Resend key pasted in chat (`docs/ops/credential-rotation-checklist.md`).
3. Enable real MySQL backups (logical dump to S3 and/or Railway volume backups if the current plan allows). Do not upgrade the plan from this PR.
4. Finish notification consolidation callers and remove leftover simulated engines. Also remove mock checkout URLs, invented wallet tx hashes, stub `wave3*` success routers, and the message-edit delete-without-rewrite path.
5. Keep PGP registration behind review even though live flags currently enable it.
6. Replace staging Forge storage with S3.
7. Add Redis or keep the new MySQL rate-limit table; current Railway services have no `REDIS_URL`.
8. Merge open module PRs only after this foundation lands, then re-audit feed/shop/voting/messaging.
9. Playwright full journeys (Stripe TEST checkout, authenticated feed post) beyond the smoke subset.
10. Independent PGP review before treating registration as production identity.

## Unverified in this audit

- Live signed-challenge registration against staging/production (done locally with a generated test key only).
- Live Stripe TEST checkout in a browser.
- SkyPulse actually posting on production (scheduler is armed in `server/_core/index.ts`; production has `ENABLE_SKYPULSE_AUTOPOST` set; runtime enablement **UNVERIFIED**).
- Whether a failed Railway deploy was ever rolled back in production.

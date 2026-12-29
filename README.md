# SKYCOIN4444

**An independent digital community for learning, creating, connecting, and playing.**

SKYCOIN4444 is an evolving application codebase that brings together social experiences, bite-sized learning, language exchange, games, live creator experiences, and an AI companion called HOPE. The codebase also contains experimental wallet, token, marketplace, and governance modules; those financial features are not represented as live or production-safe.

> **Status: development / early-access preparation.** This repository is not a verified production service, audited financial product, official cryptocurrency, government project, or endorsed product of any public figure or company. Feature presence in the code does not mean the feature is integrated, tested, secure, or available to users.

## Project and founder documentation

- [Founder profile](./docs/FOUNDER_PROFILE.md) — founder attribution, professional overview, ecosystem areas, and official links.
- [Development notes](./docs/DEV_NOTES.md) — engineering documentation changes, accuracy safeguards, and follow-up work.

## Project and founder documentation

- [Founder profile](./docs/FOUNDER_PROFILE.md) — founder attribution, professional overview, ecosystem areas, and official links.
- [Development notes](./docs/DEV_NOTES.md) — engineering documentation changes, accuracy safeguards, and follow-up work.

## Product principles

1. **Useful without a wallet.** Learning, games, language practice, creator tools, and community features should be valuable without buying a token.
2. **Human control.** HOPE AI can explain, tutor, brainstorm, and draft. Payments, publishing, account changes, and other consequential actions require clear previews and explicit user approval.
3. **Safety before virality.** Use healthy engagement loops, meaningful progress, opt-in notifications, time-awareness, moderation, and anti-abuse protections. Do not use deceptive rewards, forced streaks, or manipulative scarcity.
4. **Privacy by design.** Minimize data collection, protect credentials, document retention, and provide account export and deletion paths.
5. **Evidence over hype.** Publish performance, user, security, and financial metrics only when measured and reproducible.
6. **Open affiliations.** DOGE and the official TRUMP token are independent external assets. Any future integration must be accurately identified, use verified contract/asset identifiers, and must not imply endorsement or official affiliation.

## Core experience roadmap

| Experience | Product outcome | Release requirement |
|---|---|---|
| HOPE AI | Helpful tutor, explainer, writing partner, and project guide | Provider configured, budgets enforced, safety tests passed, actions gated by confirmation |
| Learning | Short lessons, practice, quizzes, spaced repetition, progress | Accurate source content, accessible lessons, answer validation |
| Games | Quick, fair, skill-building mini-games and friendly competition | No wagering, transparent scoring, abuse-resistant leaderboards |
| Social | Feed, groups, profiles, messaging, creator publishing | Reporting, blocking, moderation, privacy controls, spam protection |
| Language exchange | Partner matching, guided conversation, translation aids | Consent, safety tools, clear translation limitations, report/block |
| Live | Creator broadcasts, rooms, events, chat, replay | Moderation controls, stream reliability, age/safety policy, rights management |
| Identity | Email login and PGP-based account proof | Email/password with optional verification, plus proof-of-possession PGP registration, browser signing, revocation, and independent review |
| Digital assets | Optional market-data display and wallet connections | Verified market data, custody boundaries, legal review, contract audit, no fabricated prices |
| Operator console | Health, costs, errors, moderation, backups, release controls | Authenticated role-based access, audit trail, alerts, restore drills |

## Technology

- React 19, TypeScript, Vite, Tailwind CSS
- Node.js, Express, tRPC
- Drizzle ORM and MySQL (see `DATABASE_URL` in `.env.example`)
- Redis/BullMQ for optional background work
- OpenPGP library for the PGP authentication development path
- Docker Compose for local/container deployment

The project contains legacy integrations and modules that may still depend on Manus-specific services. Review `LAUNCH_READINESS.md` and `.env.example` before deployment. Do not assume this is already an independent, turnkey production stack.

## Local development

```bash
pnpm install --frozen-lockfile
cp .env.example .env
# Set a fresh database URL and required secrets in .env.
pnpm dev
```

Quality checks:

```bash
pnpm check
pnpm test
pnpm build
```

Run checks in a clean environment and preserve their logs. A command listed here is not evidence that it has passed.

## Security and money movement

- Never commit `.env`, private keys, API credentials, seed phrases, or production configuration.
- Rotate credentials that appeared in any earlier archive or repository history.
- Keep `ENABLE_FINANCIAL_FEATURES=false` and `PGP_REGISTRATION_ENABLED=false` in the environment. The server routes fail closed for payments, payouts, transfers, staking, swaps, token sales, token rewards, and public PGP enrollment until the relevant implementation, legal, operational, and independent security reviews are complete.
- Email login stays fail-closed unless `ENABLE_EMAIL_LOGIN=true`. `/api/auth/status` reports that flag. Passwords are hashed with bcrypt at cost 12. Admin access remains PGP-only through `ADMIN_PGP_FINGERPRINTS`; matching an email address never promotes an account.
- Optional email verification, password reset, and magic-link or one-time-code sign-in stay fail-closed unless an email provider is configured. Set `EMAIL_FROM` plus either `RESEND_API_KEY` or `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS`. Never commit a provider key.
- PGP private keys must remain on the user's device. The current PGP backend is a development foundation; consult `SECURITY_FINDINGS_PGP.md` and `LAUNCH_READINESS.md` before enabling it.
- Use test payment credentials and isolated demo data for demonstrations.

## Demo standard

A credible demo should show a few real end-to-end journeys, identify which parts are live versus prototype, use synthetic data, and show actual test/health/cost evidence. See `DEMO_READINESS.md`, `PRODUCT_QUALITY_ROADMAP.md`, `FUNDING_READINESS.md`, and `RELEASE_EVIDENCE_REGISTER.md`.

## Production release candidate

See [RELEASE_CANDIDATE_PLAN.md](./RELEASE_CANDIDATE_PLAN.md) for the ordered release gates and [RELEASE_EVIDENCE_REGISTER.md](./RELEASE_EVIDENCE_REGISTER.md) for evidence tracking. Run `pnpm release:gate` after configuring a staging `.env`. A passing configuration gate is not a security audit, certification, or production approval.

## Sprint 69 verification evidence

Local gates on `cursor/sprint-47-production-hardening-1c90` after merging GitHub `main` `35ca880`, `80b58c3`, `291efcd`, and `2650fea`:

- `pnpm check`, `pnpm lint`, and `pnpm build` passed.
- `pnpm test` executed 4491/4491 Vitest tests.
- `pnpm test:static` executed 428/428 tests against the live local server.
- `pnpm release:gate:test` executed 295/295 tests.
- Combined executed count is 5214.
- Local `/api/health` reported `financialFeaturesEnabled=false` and `pgpRegistrationEnabled=false`.
- Local `/api/oauth/login` and `/api/auth/login` returned HTTP 410.
- Playwright desktop and 390px smoke passed 108/108 checks on `/`, `/social`, `/login`, `/signup`, `/boards`, and `/about`. Founder portraits and founder bio copy on `/about` were unchanged.
- `/login` and `/signup` kept the interactive PGP walkthrough with PGPony as the default tab, and used a minimal top-bar instead of the full site navigation.
- Home Live Resources now shows System Status (`/status`) and the flagship repository `https://github.com/blueskyler-a444a/production-skycoin4444`. The leftover archive cards and development-checkpoint footer line are gone.
- GitHub CI now provisions MariaDB, a generated session secret, and Drizzle migrations so `pnpm test` can run without the local production database.
- GitHub CI `verify` passed on `ad2a00b` after merging `main` `2650fea`.

See [SPRINT_69.md](./SPRINT_69.md) for the merge notes, chrome changes, and remaining limitations. This repository is still an early-access evaluation candidate, not a production-ready service.


# SKYCOIN4444 — Sprint 93: Speed, SEO, and security hardening

Date: 2026-12-29

This sprint branches from latest `main` (`3a078574`, Blackjack/guest arcade #30). Financial features stay fail-closed. PGP registration stays fail-closed. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410. No database migration.

## Goal
Make skycoin4444.com faster on mobile, crawlable, and safer on the newest guest-play, checkout, referral, zap, and admin surfaces.

## What landed
- Dropped the production Manus runtime HTML inject, subset Google fonts, compressed OG/PWA images, lazy-loaded overlay chrome, and added long-cache headers for hashed assets.
- Added a CI bundle-size budget after `pnpm build`.
- Generated `robots.txt` and `sitemap.xml`, kept per-route titles/canonicals, and added Organization/WebSite/VideoGame JSON-LD.
- Alias hosts `.net` / `.info` / `.store` still 301 to `https://skycoin4444.com`.
- Security: PGP-only admin, CSRF origin checks, Permissions-Policy, DENY framing, fail-closed flash-drop/zap/referral payouts, guest-play rate limits and seed validation.
- `/api/ready` already existed and was left in place. `/api/health` was not changed.

## Guardrails
- SKY444T remains a $0-value sandbox utility credit.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration defaults stay intact.
- `/about` founder portraits and bio copy were not edited.

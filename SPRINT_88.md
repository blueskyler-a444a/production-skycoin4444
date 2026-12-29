# SKYCOIN4444 — Sprint 88: First-10-seconds home polish, instant search, and share cards

Date: 2026-12-29

This sprint branches from latest `main`. It builds on the Sprint 78 nav registry and Sprint 75 PWA shell. Financial features stay fail-closed. PGP registration stays fail-closed. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410. No database migration.

## Goal
Make the first 10 seconds on skycoin4444.com feel polished and alive: live/sandbox hero stats, one-tap destination pills, global search, and crisp share cards.

## What landed
- Home live hero reads `platform.homePulse`: live online count, sandbox tips today, Mistake Jar charity pot, and recorded recent wins. Empty values stay empty.
- One-tap pills: Blackjack, Arcade, Daily Wheel, Hangouts, Reels, Super Shop, Sky School, HOPE AI, Charity, Litty Lounge (21+).
- Command palette searches the nav registry plus games, courses, shop categories, squads, bounties, and charity causes. Opens with Cmd/Ctrl+K and a mobile header search button.
- Per-route titles/descriptions, Open Graph/Twitter cards, 1200×630 OG image, and polished PWA icons/manifest.
- `/api/health` now reports `process.env.ENABLE_PGP_REGISTRATION === "true"` and stays fail-closed when unset.

## Guardrails
- SKY444T remains a $0-value sandbox utility credit.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration defaults stay intact.
- `/about` founder portraits and bio copy were not edited.

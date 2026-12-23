# SKYCOIN4444 — Sprint 75: Guest Try-Before-PGP sandbox, installable PWA + push, and 60-second starter questline

Date: 2026-12-23

This sprint branches from latest `main`. Financial features stay fail-closed. PGP registration stays fail-closed. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410.

## Goal
Let visitors feel the product in the first 60 seconds, install Skycoin4444 as a mobile PWA with Web Push, and complete a five-step starter questline worth 100 sandbox SKY444T.

## What landed
- Guests get 3 signed demo charity spins on `/gaming`, a pending pot capped at 50 SKY444T, and a conversion modal into `/signup?claimGuestBonus=1`.
- `/dating`, `/boards`, `/shop`, `/social`, `/gaming`, and `/charity` stay browsable with guest CTAs.
- Welcome bonus credit is idempotent: max once per user.
- `manifest.webmanifest`, `sw.js`, install prompt (Chrome + iOS Add to Home Screen), and push subscription tRPC endpoints with in-app fallback when VAPID is unset.
- Starter quest widget with server-side `quests.getStarterProgress` and `quests.claimStarterStep`.
- Migration `0027_sprint75_pwa_push_starter_quests` follows journaled `0026`.

## Guardrails
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration defaults stay intact.
- `/about` founder portraits and bio copy were not edited.

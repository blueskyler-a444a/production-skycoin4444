# SKYCOIN4444 — Sprint 92: Quick Play casual skill games

Date: 2026-12-29

This sprint branches from latest `main`. Financial features stay fail-closed. PGP registration stays fail-closed. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410.

## Goal
Add highly replayable casual skill games that guests can play without signing in. These are not gambling games.

## What landed
- `/play` Quick Play hub and `/play/<game>` cabinets: Sky Stack, 2048, Neon Snake, Tap Flyer, Gem Cascade, Sky Dash, Daily Word, and Sky Quiz.
- Daily challenge seeds, streaks, combos, personal bests, guest leaderboards (daily / weekly / all-time), achievements, share cards, mute, reduced motion, haptics, and one-tap restart.
- Server-validated scores with sanity bounds, rate limits, and small signed-in sandbox SKY444T / charity XP rewards.
- PixiJS 8.24.0 (MIT) for canvas cabinets. See `THIRD_PARTY_NOTICES`.
- Migration `0040_sprint92_casual_play` is the last journal entry, with `when` `1798182000000` (one hour after main's then-latest `1798178400000`).

## Guardrails
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit. No fiat cash-out.
- `/about` founder portraits and bio copy were not edited.
- Casino games, roulette, and crypto originals were left to other sprints.

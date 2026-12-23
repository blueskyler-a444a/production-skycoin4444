# SKYCOIN4444 — Sprint 81: Messaging 2.0, Crypto Charity Arcade, Sky School Academy & Viral Share Cards

Date: 2026-12-23

This sprint branches from latest `main`. Financial features stay fail-closed. PGP registration stays fail-closed. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410.

## Goal
Make messaging, charity arcade play, and Sky School sticky enough that people invite friends, share wins, and come back for streaks.

## What landed
- `/messages` adds group rooms, invite codes, voice notes, reactions, typing, vanish timers, party-call UI with screen share and a live timer, plus in-chat Coinflip / Trivia challenges.
- `/gaming` adds SkyCrash, Neon Plinko, PvP Coinflip, and 60-second Trivia Blitz. Crash/Plinko/Coinflip stay fail-closed while `ENABLE_FINANCIAL_FEATURES` is false. 10% of crash/plinko pools and 10% of coinflip pots feed charity impact.
- `/academy` adds four learn-to-earn tracks with micro-quizzes, hearts, streaks, HOPE AI tutor drawer, and verifiable certificates.
- `ViralShareCard` copies a share image, invite link, or X intent with `?ref=<handle>`.
- Migration `0030_sprint81_arcade_messaging2_skyschool_viral` follows journaled `0029` after parallel sprints 76 and 77 landed on `main`.

## Guardrails
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit modeled at $0.44. No fiat cash-out.
- `/about` founder portraits and bio copy were not edited.

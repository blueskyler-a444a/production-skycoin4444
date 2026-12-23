# SKYCOIN4444 — Sprint 71: Universal tipping, private calling, and consensual dating raffles

Date: 2026-12-23

This sprint branches from `main` `6c16143`. Financial features stay fail-closed. PGP registration stays fail-closed. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410.

## Goal
Add sandbox SKY444T tipping everywhere, upgrade private messaging with optional PGP mode, burn-after-reading, and WebRTC voice/video calls, and publish an opt-in 18+ dating hub with Super-Gift spotlights and 500-coin Charity Date Raffles.

## What landed
- Reusable `TipButton` / `TipModal` with amounts 1, 5, 10, 25, 100, 500, custom SKY444T, and gift badges Rose, Crown, Spotlight, Rocket, Heart.
- Tips wired onto social posts and comments, live rooms and live chat, private DMs, dating profiles, and board threads. Live rooms show a floating tip banner.
- Every tip splits 85% recipient / 10% platform / 5% Charity Impact and writes `universal_tips` plus `economy_revenue_ledger`.
- `/messages` is a private 1:1 inbox with unread counts, optional PGP ciphertext, burn-after-reading, in-chat tips, and WebRTC calls with offer/answer/ICE signaling.
- `/dating` is an opt-in 18+ hub: profile fields, like/match unlocking private chat, Super-Gift spotlight pins, and Charity Date Raffles defaulting to 500 SKY444T with 50/40/10 split and SHA-256 server+client seed draws.
- Navigation includes `/dating` and `/messages`. Migration `0024_universal_tips_dating_calling` is numbered 0024 so it does not collide with a future 0023.

## Guardrails
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit. Dating raffles are consensual social experiences, not paid dates or cash prizes.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration defaults stay intact.
- `/about` founder portraits and bio copy were not edited.

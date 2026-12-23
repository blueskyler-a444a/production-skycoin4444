# SKYCOIN4444 — Sprint 79: Hangout Rooms, SkyReels Tip Explosions, Jukebox & Creator VIP Clubs

Date: 2026-12-23

This sprint branches from latest `main`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth login still returns HTTP 410. Financial features and PGP registration stay fail-closed.

## Goal
Ship drop-in voice/video hangouts, vertical SkyReels with Tip Explosions, a watch-together tip-to-queue jukebox, and creator VIP Clubs.

## What landed
- `/hangouts` live-room hub with Chill, Music & Jukebox, Gaming & Charity, Tech & Sky School, and 21+ Litty Lounge categories.
- Create room, join as listener, raise hand for speaker seats, reaction bursts, live chat, and 1-tap SKY444T host tips on the 85/10/5 split.
- WebRTC mic/camera hooks with interactive fallback when permissions are denied.
- `/reels` full-viewport vertical player with wheel, swipe, arrow keys, mute, captions, inline comments, VIP CTA, and 5/25/100 Tip Explosions.
- Jukebox panel in hangout rooms, linked from `/boards/litty`, with sanitized URLs, upvote/boost, tip-to-queue, bump-to-next, and idempotent ledger writes.
- Creator VIP Clubs with monthly SKY444T passes, VIP Supporter Badge, gated lounge feed, supporter leaderboard, and 10% charity routing.
- Migration `0030_sprint79_hangouts_reels_jukebox_vip` follows journaled `0029` from Sprint 77. Sprint 78 already reserved `/hangouts` in the nav registry; this sprint replaces the placeholder hub with live rooms.

## Guardrails
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit modeled at $0.44.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration defaults stay intact.
- `/about` founder portraits and bio copy were not edited.

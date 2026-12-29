# SKYCOIN4444 — Sprint 98: Charity full circle

Date: 2026-12-29

Branched from GitHub `main` after Sprint 84. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed.

## What landed
- Shared Impact Points ledger fed by demo-chip wins, shop orders, tip round-ups, Sky School lessons, SkyPulse posts, quests, the Charity Wheel, donate-your-win, and raids
- Live Community Pot bar in the header and on home, with celebration FX when monthly goals unlock
- Monthly tiers for modeled meals, trees, and school supplies, plus a built-in community vote and a `/vote` hook for Sprint 96
- Daily Good Deed quest chain, 7-day giving streak with freeze, Spark → Beacon → Guardian Angel levels, badges, weekly raids, and a weekly leaderboard with share cards
- Daily free Charity Wheel spin that awards impact multipliers, plus admin Match Hour 2x
- Public `/impact` page with totals, destinations, and admin-entered HTTPS photo receipts
- Profile charity badge, game result impact counters, donate-your-win, and shop product impact labels

## Guardrails
- Impact Points are community recognition, not cash donations and not tax-deductible
- Actual donations, when made, are made by the company
- SKY444T remains a $0 Sepolia testnet utility credit
- Daily caps and per-minute rate limits apply to Impact Point earning
- `/about` founder portraits and bio copy unchanged

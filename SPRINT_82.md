# SKYCOIN4444 — Sprint 82: Squads, co-op chests, micro-bounties, and proof of charity

Date: 2026-12-23

This sprint branched from GitHub `main` at `b8130f2`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed.

## Goal
Add four viral-growth pillars: 5-person charity squads with weekly turf wars, co-op mystery chest links, a SKY444T micro-bounty escrow board, and a public PGP-signed proof-of-charity impact map.

## What landed
- `/squads` create/join flow with 4-character tags, invite links, a 5-member cap, live weekly turf scores, Squad Crown badges, and a 1.25x Charity XP team multiplier for top squads.
- `/chests` and `/chests/:code` co-op mystery chests with a 10-minute timer, 3-party unlock, unique user/device/IP checks, daily limits, and referral attribution for brand-new accounts.
- `/bounties` peer-to-peer gigs with server-side SKY444T escrow, proof submission, 85/10/5 release, and refund-on-cancel.
- `/impact-map` public receipt explorer with regional visualization, category breakdown, SHA-256 hashes, PGP signatures, Verify Receipt, and Share Impact.

## Guardrails
- Migration `0033_sprint82_squads_chests_bounties_impact_map` follows `0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs`.
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit modeled at $0.44.
- `/about` founder portraits and bio copy unchanged.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled by default.

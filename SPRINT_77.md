# SKYCOIN4444 — Sprint 77: Good Karma, Mistake Jar, Charity Round-Up & Community Cause Voting

Date: 2026-12-23

This sprint branched from GitHub `main` at `a06bb23` (Sprint 73). Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed. Campaign donation processing stays disconnected.

## Goal
Make charity feel warm, playful, and useful after rough edges: Good Karma ranks, a Mistake Jar wall, 1-tap Round-Up, Good Deed Bounties, and weekly karma-weighted cause voting.

## What landed
- Good Karma Score and Redemption Ranks (`Turning It Around` → `4444 Guardian`) on `/charity`, `/dashboard`, profiles, and the wallet HUD
- Interactive Mistake Jar with 1/5/25/100 SKY444T drops, optional anonymous notes, coin-drop animation, shareable modeled-impact receipts, Forgiven / Respect +1, and Match Their Jar
- Persistent Round-Up toggle (`off` / `+10%` / `+25%`) on the HUD, `/gaming`, `/gaming-for-charity`, `/marketplace` (`/shop`), and dating/tip flows, with 2x Good Karma
- Good Deed Bounties with idempotent check-offs, peer upvotes, and rate limits
- Weekly Community Cause Voting across Youth Mental Health, Clean Water, Local Food Banks, Animal Rescue, and Tech Education for Kids
- Migration `0029_sprint77_good_karma_mistake_jar`

## Guardrails
- SKY444T remains a $0.44 modeled utility credit / $0 Sepolia testnet sandbox token
- Modeled meals, mentorship hours, and clean-water days are illustrations, not verified disbursements
- Confession notes strip markup and block doxxing / illegal solicitation
- `/about` founder portraits and bio copy unchanged

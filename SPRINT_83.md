# SKYCOIN4444 — Sprint 83: Flash Drops & Group Buys, HOPE AI Multi-Mode, Auto-Translate & Creator Studio

Date: 2026-12-23

Branched from GitHub `main` at `635734c`, then merged through Sprint 82 at `352612c0`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed.

## What landed
- Super Shop **Flash Drops** with live countdown, limited-stock badges, and 1-tap SKY444T or Stripe test checkout routed to `/admin` fulfillment
- **Social Group-Buys** with 3/5/10 buyer tiers (10% / 20% / 30% + 2x charity) and a Share to Unlock Discount invite link
- HOPE AI **Wingman / Tutor / Shopper / Code Coach** modes on `/ai`, `/hope-ai`, and the quick-assistant drawer, metered slightly above Groq cost with 10% modeled charity
- `translation.translateText` with locale validation, content-hash cache, and deterministic test fallback; 1-tap Translate on feed, boards, DMs, dating bios, and language rooms
- `/studio` Creator Earnings & Charity Impact Studio with source breakdown, top supporters, ledger, tip goal / VIP / impact card actions, and CSV export
- Migration `0035_sprint83_flash_drops_hope_modes_studio` after `0033_sprint82_squads_chests_bounties_impact_map` (`0034` is reserved for PR #14)

## Guardrails
- SKY444T remains a $0.44 modeled utility credit / $0 Sepolia testnet sandbox token
- Stripe checkout stays test-only and fail-closed without `STRIPE_SECRET_KEY`
- `/about` founder portraits and bio copy unchanged

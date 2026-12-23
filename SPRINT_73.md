# SKYCOIN4444 — Sprint 73: The Litty Lounge, 21+ Smokers Area Board

Date: 2026-12-23

This sprint branched from GitHub `main` at `1ec687a`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed.

## Goal
Add a dedicated 21+ Litty Lounge board at `/boards/litty` with lounge atmosphere, interactive hangout hooks, and full `/boards` thread/reply parity.

## Lounge
- `litty` is a first-class board: Smokers Lounge / Litty Group, featured on `/boards`, route `/boards/litty`
- 1-click `I'm 21+ — Enter the Litty Lounge` gate persisted in localStorage and sessionStorage
- House rule: 21+ social hangout for music, late-night thoughts, munchies, glass/accessories, and chill vibes — strictly no illegal sales, sourcing, or trafficking
- Thread and reply reports append to the public `/modlog`
- In the Rotation counter with Join / Pass the Vibe
- Mood flair tags and catalog filters
- Optional muted-by-default Web Audio lo-fi pad
- Conversation starter chips in the new-thread composer
- Five starter lounge threads seeded idempotently

## Guardrails
- Migration `0026_litty_smokers_lounge_board` is numbered 0026 so it does not collide with 0023–0025
- `/about` founder portraits and bio copy unchanged
- `$0` Sepolia / `$0.44` utility-credit disclosures remain
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled by default

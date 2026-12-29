# SKYCOIN4444 — Sprint 84: Sound, celebration FX, Charity Impact Pledge Card, and page polish

Date: 2026-12-29

Branched from GitHub `main` at `38e5159`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed. No database migration was required.

## What landed
- Opt-in Web Audio synth celebration engine with no external audio files
- Header mute toggle, default muted, persisted in localStorage
- Shared `useCelebrationFx` hook for tips, wheel spins, arcade wins, boss unlocks, and dating matches
- Celebration motion is skipped when `prefers-reduced-motion` is set
- Interactive Charity Impact Calculator and shareable Pledge Card on `/charity` and `/karma`
- Modeled cause rates reuse the published Good Karma illustrations and label SKY444T as a testnet utility credit
- Polish pass on `/hangouts`, `/reels`, `/academy`, `/dating`, `/gaming`, `/shop`, `/karma`, and `/studio` for 390px and 1280px, with extra bottom space so VoiceControlBar stays reachable
- Trust footer padding on small screens so canary / mod-log / dead-drop links stay above the mobile nav and VoiceControlBar

## Guardrails
- SKY444T remains a $0 Sepolia testnet utility credit modeled at $0.44
- Modeled meals, mentorship hours, shelter days, and clean-water days are illustrations, not verified disbursements
- `/about` founder portraits and bio copy unchanged
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled by default

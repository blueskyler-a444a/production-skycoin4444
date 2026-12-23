# SKYCOIN4444 — Sprint 70: Golden Ticket UI/UX polish, mobile overlap audit, and live QA fixes

Date: 2026-12-23

This sprint branched from GitHub `main` at `6c16143`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed.

## Goal
Polish the Golden Ticket loop, fix desktop and 390px overlap, and close the live QA findings from `skycoin4444.com`.

## Live QA
- HOPE AI now resolves Groq/OpenAI-compatible URLs without a missing or doubled `/v1`, defaults `llama-3.1-8b-instant` for Groq, and logs provider token usage when Groq responds.
- `/dashboard` shows the signed-in PGP handle, initials, XP, rank, streak, and SKY444T instead of the founder card. The previous `user.openId === user.openId` check treated every account as the founder.
- Mobile bottom nav and the Hope heart hide while a modal is open. Dropship checkout sits above the bottom chrome. Main content uses extra bottom padding.
- `/hope-ai` header no longer sticks under the site chrome. Persona chips scroll horizontally at full label width.
- Token-store custom buys require a whole quantity greater than 0.
- Charity Wager presets now include 1, 2, and 5 SKY444T, plus coin-flip / wheel spin motion.
- Signed-in header uses an account pill and sign-out menu. HUD ticker uses the actor handle instead of `Operator`.
- PGP generate copy is `Create Instant Browser PGP Key`. The manual decrypt box hides during 1-Tap. New signed-in users are prompted to set an anti-phishing phrase.
- The SKY444T treasury disclaimer collapses into a compact pill on secondary pages.
- Nested `<main>` wrappers on login, signup, canary, dead-drop, modlog, and admin were removed.

## Golden Ticket loop
- Floating `+SKY444T` / `+XP` reward toasts
- Streak flame pulse in the HUD
- Charity Wager result burst
- Sky School quiz answer and streak progress fills
- First-Time PGP Onboarding Strip on `/`
- Token-store `$0.44` pack breakdown, dropship `+44%` cards, 3-method checkout, and five-pillar revenue / cost / net margin cards

## Guardrails
- `/about` founder portraits and bio copy unchanged
- `$0` Sepolia / `$0.44` utility-credit disclosures remain
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled by default

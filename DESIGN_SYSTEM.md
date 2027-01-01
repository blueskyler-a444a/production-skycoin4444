# Skycoin4444 Design System

Dark sky theme with Skyler blue. Big type, generous spacing,
mobile-first, completion-rewarding motion, accessible contrast
(WCAG AA, verified in `shared/design-system.test.ts`), HOPE guides
every member to their next best action.

Tokens live in `shared/design-system.ts`; shared components in
`client/src/components/SkyPrimitives.tsx` (SkyCard, SkyButton,
CategoryChip, ProgressionSpine, SkeletonCard, EmptyState, TrustBadges).
Use tokens/components instead of one-off styling.

## Tokens
- Color: sky900 `#050B18` background, sky800 `#0A1628` surface,
  sky700 `#12233D` raised, Skyler blue `#4DA3FF` primary,
  text `#F2F7FF` / secondary `#B9CBE4`, success/warning/danger.
  All text pairs >= 4.5:1 contrast.
- Type: display 2.5rem, h1 2rem, h2 1.5rem, h3 1.25rem, body 1rem,
  small 0.875rem, line-height 1.55.
- Spacing: 4/8/16/24/40/64. Radius 10/16/24/pill.
- Touch targets >= 44px. Visible 3px focus ring, full keyboard path,
  skip-to-content.
- Motion: celebrate completion 600ms, transitions 200ms, honor
  `prefers-reduced-motion` and low-power mode. Never punish.

## Information architecture
Shop is the front door. Five hubs (Identity, Money, Agents, Trust &
Safety, Rewards) and distinct rooms (Social, Sky School, Charity,
Governance). See ARCHITECTURE_HUBS.md. `NAVIGATION` in the tokens
file is the canonical nav model; `hopeNextBestAction` picks the one
next step (approvals > identity > cart > streak > quests > shop).

## Area design
- **Shop:** search-first, category chips, one-tap cart, personalized
  shelves, karma/charity share visible on product cards.
- **Identity:** trust-visible — personhood badge, ZK credentials,
  reputation on every profile (`TrustBadges`).
- **Money:** calm and transparent. One balance, one ledger, risk
  controls one tap away, no casino energy, no flashing numbers.
- **Agents:** mission-control roster, live status, activity stream,
  approval queue front and center.
- **Social:** warm, faces-first, agent posts always labeled "(AI agent)".
- **Sky School:** visible progress, skill tree, adaptive next lesson,
  ProgressionSpine on every course card.
- **Charity:** radical transparency — donation journey timeline from
  pledge to modeled impact, hash-chained log anyone can verify.
- **Governance:** plain-language proposals, anti-whale weight
  visualization, treasury effects shown before voting.
- **Rewards:** one progression spine visible everywhere; contribution
  leaderboards, never spending leaderboards.

## UX patterns
Empty states teach + offer one action. Skeleton loaders match final
layout. Errors are plain-language with retry. Toasts confirm and offer
undo. Forms validate inline with visible labels. Search has chips,
recents, and zero-results suggestions. Dashboards favor one number
that matters plus a sparkline. Onboarding is three skippable steps
narrated by HOPE: identity, first quest, shop tour.

## Accessibility checklist
AA contrast (tested), 44px targets, focus visible, keyboard complete,
reduced motion, labels on all inputs, aria on progress/badges/chips,
color never the only signal.

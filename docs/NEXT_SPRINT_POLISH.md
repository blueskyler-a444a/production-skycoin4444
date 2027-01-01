# Next sprint polish

Scope: first impression, Wave 1 depth, founding-user UI, README/SECURITY
accuracy. Nothing deployed; no hosting, spending, payments, custody,
minting, mainnet, gambling, pumping, or fake engagement.

## Changes

- Removed the pre-existing "Play Blackjack" home CTA and quick pill;
  replaced with "Start the living launch" / "Living launch" (`/living`).
  The legacy blackjack route itself was not deleted in this sprint —
  removing routes/games is a separate, larger decision.
- Home status line now labels testnet simulation and states SKY444T is
  Sepolia testnet only with no mainnet, market price, or promised returns.
- Home text links and quick pills meet 44px touch targets.
- `/living` gains landmarks, skip link, section navigation, honest
  status copy, and the founding-users panel.
- Wave 1 screens: responsive auto-fit grid (no horizontal overflow),
  aria-live loading/error/empty/ready states via `wave1ScreenState`,
  busy guard against double submits, formatted balance, ledger empty
  state with receipt expectation.
- Founding-users panel wired to `foundingUsers.overview` and
  `foundingUsers.validateWaitlist`: pseudonym-only preview, interest
  toggles with `aria-pressed`, server validation result, explicit
  "stored: no / no spot promised". No personal data is collected.
- `shared/next-sprint.ts` + tests lock the guardrails: no gambling or
  hype terms in first impression, honesty line required, 44px targets,
  a11y contract, founding panel stores/promises nothing.
- README and SECURITY.md updated for current status (main #267–#280+,
  testnet/simulation, Railway staging not deployed, local run, supported
  versions, vulnerability-reporting placeholder with no invented contact).

## Honest limits

- Staging still does not exist; Wave 1 persistence is in-memory until the
  manual migration is verified in a real staging database.
- Founding signup is a preview only until staging plus counsel-reviewed
  terms/privacy exist.
- Legacy gambling-adjacent routes/pages elsewhere in the repo remain a
  follow-up audit item; this sprint removes them from the first
  impression and locks that with tests.

# Legacy gambling audit

Skycoin4444 has no gambling mechanics. This sprint disabled legacy wagering
surfaces found in the pre-existing codebase:

- Routes `/casino`, `/arcade`, `/fair`, `/live/charity-bot`, and 20
  `/game/*` wagering routes (crash, slots, blackjack, video-poker, dice,
  roulette, plinko, coinflip, meme flips/plinko, mines, limbo, hilo, keno,
  towers, wheel, diamonds) now redirect to `/play` skill games.
- All `guestPlay.*` chip/wager mutations fail closed `FORBIDDEN`.
  Read-only state/history/verify queries remain for audit.
- Casino/blackjack removed from nav, search, voice aliases, sitemap, and
  route meta. GamingHub featured blackjack/casino/daily-wheel/charity-arcade
  panels removed.
- Preserved: `/play`, `/games`, `/gaming`, `/trade-room` paper trading
  (simulation only), `/living`.
- Canonical inventory: `shared/gambling-audit.ts` with tests.

Dormant legacy page/component code remains in the repo but unreachable from
routing/discovery; deleting it is a follow-up sprint. No payments, custody,
minting, mainnet, or cash-out are enabled.

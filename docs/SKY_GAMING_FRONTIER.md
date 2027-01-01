# SkyGaming Expansion + Lawful Crazy Frontier

Stacked on PR #268 (`muse/super-app-30-areas`), which stacks on PR #267.
Merge order: #267, then #268, then this PR. Nothing merged by Muse.

## Guardrails (explicit)

Skyler chose lawful frontier. **No** gambling, evasion, money laundering,
sanctions/tax dodging, scams, or price pumping. Simulated credits only;
no real money, custody, minting/transfers/mainnet, live trading,
payments/payouts, dark patterns, or pay-to-win.

## SkyGaming (`shared/sky-gaming-frontier.ts`)

- **Catalog:** 20+ games, every one skill-based, `gambling: false`,
  `payToWin: false` by construction.
- **Chess Universe:** bullet/blitz/rapid/classical, puzzles, puzzle rush,
  HOPE coach move classification + lesson hooks, opening/endgame/tactics
  trainer, club leagues, simul events with charity pools, kid-safe chess
  school (parent approval, no public kid profiles, chat off by default).
- **Strategy & Mind:** Go scoring, checkers capture detection, reversi
  flip logic, backgammon skill mode (provably fair dice, never wagered),
  tower defense, city builder tied to the living map, paper trading
  league (risk-adjusted, rule breaks disqualify).
- **Word & Knowledge:** word duels, SkySchool trivia leagues with
  certificate eligibility, language games with verified-partner safety,
  SkyLive quiz battles.
- **Co-op & Social:** labeled agent teammates with skill caps, SkyChat
  party games, family game night (session caps, no purchases), community
  boss battles releasing pre-funded charity pools.
- **Creator Games:** Dream Studio publishing to the shop, 70/20/10
  creator/platform/charity simulated-credit split, remix attribution,
  game jams.
- **Seasonal & Live:** rating-seeded brackets, charity pool allocation
  (winners direct credits, receive karma/badges), spectating/replays
  with consent, labeled agent commentators, rarity collectibles.
- **Fair play:** Elo, personhood-gated skill matchmaking, anti-cheat
  signals routed to human review (no automatic bans, appealable),
  parental controls.

## Lawful frontier depth

- **Prediction markets as information tools:** capped paper credits per
  user (anti-whale), consensus probability, Brier/log calibration
  scoring, karma only, **never cash-out**.
- **Agent economy:** reputation v2 from audited outcomes; treasury
  policy simulation (reserve/charity/burn percentages, agent ops cap,
  human approval over cap). Simulation only.
- **ZK/personhood/forward secrecy:** predicate commitments (prove a
  band, never reveal raw value; real ZK circuit phased), personhood
  tiers without government ID, hash-ratchet forward secrecy demo
  (production: audited Signal-style protocol).
- **Digital twin:** group HOPE-to-HOPE scheduling with consent gates;
  busy hours never shared raw; humans approve.
- **Dream studio + living map:** pipeline stages with creator ownership;
  map quests with check-in privacy.
- **Verifiable rarity:** supply proof hash, trait rarity percentages,
  earned or known-cosmetic acquisition — **never loot boxes**.
- **Provably fair earned mechanics:** commit-reveal seed, transparent
  odds summing to exactly 1, anyone can verify; earned only, cannot be
  purchased/staked/cashed out. Transparency engineering, not gambling.

## Honest status

Implemented + tested domain logic in this PR. Deployed/operational only
after Skyler merges the stack and staging/production verification passes.
Frontend screens per game remain follow-up work.

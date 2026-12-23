# SKYCOIN4444 — Sprint 76: Daily habit loops and weekly retention

Date: 2026-12-23

This sprint branched from GitHub `main` at `a06bb23`. Founder portraits and bio copy on `/about` were not changed. Legacy OAuth remains HTTP 410. Financial features and PGP registration stay fail-closed.

## Goal
Add live platform highlights, a daily charity wheel, escalating login-streak chests, a weekly community charity boss goal, and seasonal leaderboards.

## What landed
- Dismissible `GlobalActivityTicker` under the main header, fed by `activity.getLiveTicker`, with a signed-in `Congratulate / Tip +1` action on the existing universal tipping ledger.
- Animated Daily Charity Wheel with one server-rolled spin per UTC day, plus `/gaming` and `/dashboard` quick access.
- Seven-day streak chest track and a 25 SKY444T Streak Freeze that protects one missed login day.
- Weekly Community Charity Boss Goal on Home, `/charity`, and `/gaming`, with admin override on `/admin`.
- `/leaderboards` weekly leagues across donors, tippers, charity gamers, and board/lounge hosts, plus animated profile frame badges.

## Guardrails
- Migration `0028_sprint76_habit_loops_leaderboards` follows `0027_sprint75_pwa_push_starter_quests`.
- SKY444T remains a $0-value Sepolia testnet / in-app utility credit.
- `/about` founder portraits and bio copy unchanged.
- `ENABLE_FINANCIAL_FEATURES=false` and PGP registration disabled by default.

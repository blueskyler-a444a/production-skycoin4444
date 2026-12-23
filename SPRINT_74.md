# SKYCOIN4444 — Sprint 74: Hands-free voice navigation, Hawking Accessibility Mode, and expanded Dating/Spoil nav

Date: 2026-12-23

This sprint branches from `main` `45b9d75`. Founder portraits and bio copy on `/about` were not changed. Financial features and PGP registration stay fail-closed.

## Goal
Add continuous no-click voice navigation, Stephen Hawking accessibility modes, and one-tap / one-command access to Dating & Spoil, Messages, Boards, Gaming for Charity, Super Shop, Token Store, Social, Live, HOPE AI, Sky School, Economy, Charity, and Dashboard.

## What landed
- Global `VoiceAccessibilityProvider` and floating `VoiceControlBar` with persisted mic listening, audio ducking, and TTS that pauses the mic while speaking.
- Fuzzy `voiceCommandParser` for slurred transcripts, number words, dating/spoil/tip 500 with confirm-before-spend, and charity gaming bets.
- Hawking single-switch scanning and optional Track Eyes dwell-to-click. Track Eyes stays **off by default** and turns on only from the HUD or “track eyes” voice commands.
- Area shortcut bar plus header/mobile destinations for the new surfaces. Litty Lounge is live at `/boards/litty`; voice commands “go to litty” and “smokers lounge” open that board.

## Guardrails
- Dating remains consensual 18+ Charity Date Raffle / Super-Gift Spotlight. Coin spend waits for “confirm” / “send it”.
- SKY444T remains a $0-value sandbox utility credit. No fiat cash-out.
- `/about` founder portraits and bio copy were not edited.

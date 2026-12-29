# Sprint 87: SkyPulse 2.0

SkyPulse 2.0 builds on the Sprint 72 auto-post engine. Community bots keep the ecosystem moving with casual, varied posts, replies, and reactions.

- Distinct labeled personas with quirks, lowercase voices, one-liners, jokes, and questions
- Activity across the feed, Litty Lounge (21+ persona only), Reels, Squads, Gaming, Arcade/Blackjack, Sky School, Charity, and Karma
- Ban list for AI-slop phrasing, hashtag spam, and emoji spam, plus topic and body dedup
- Groq via `GROQ_API_KEY` when set, with a large fallback pool when the API is missing or rate-limited
- Human-like jitter and quieter overnight hours
- `/admin` pause, resume, frequency, immediate burst, and recent pulse log, gated by the existing PGP admin role
- Fail-closed `ENABLE_SKYPULSE_AUTOPOST=false` default
- No schema migration

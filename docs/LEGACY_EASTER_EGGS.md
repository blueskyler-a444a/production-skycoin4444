# Family Legacy Easter Eggs — Blue Trail

Built with love. Follow the blue, HOPE teaches, SkySchool, 4444.

- Blue trail clues across living, HOPE, school, community, shop, games, live, local Fayetteville, charity, language — now two layers: `BLUE_TRAIL` plus a deeper second clue per room in `BLUE_TRAIL_DEEP`.
- Kaylee dedication (`KAYLEE_DEDICATION`, "Kaylee's Blue Thread", chapter 1) alongside the kids' legacy eggs — first name only, no other personal details, guardrails unchanged.
- 17 daily-rotation eggs (deterministic, same for everyone, no odds), including HOPE why-again, community welcome, shop "built with love", quiet chess move, four blue stars on family-safe live, Fayetteville Greenway/Square roots, first hello on the Asia language bridge, unseen charity, SkySchool teach-back, and 4444 four-corners.
- `FOUR_FOURS`: the four 4444 pattern clues (corners, Fayetteville seasons, four hellos, four stars). 4444 is a family signature, never a price tag or purchasable rarity.
- `HOPE_EGG_PROMPTS`: eggs open by HOPE teaching, never by tricking.
- Five progressive story chapters: Follow the Blue; HOPE Teaches; 4444; Home and Away; The Kindness Ledger. Chapters unlock by rooms explored (`unlockedChapters`) — progress, never timers or pressure.
- `legacyProgress()`: calm summary (eggs/rooms/chapters/achievements/karma) with one gentle next hint; junk ids ignored. Achievements pay karma/story only, deduped via `karmaForAchievements()`.
- Family legacy vault/time capsule: owner-written, sealed until a chosen day; title/message required and capped; SSN, email, and phone patterns blocked.
- Parent controls (`SAFE_PARENT_CONTROLS` / `validateParentControls`): family features off by default; public kid profiles, adult-minor private contact, child location sharing, and purchases in family features fail closed.
- Child-safe: no personal data about children, no public kid profiles, parent controls, no adult-minor private contact.
- No gambling, loot boxes, paid rarity, chance rewards, streak punishment, FOMO, or dark patterns. `legacyAudit()` scans egg text for banned mechanic language and checks every room has both trail layers.
- Accessibility: text hints never color-only, 44px targets, aria-live/aria-pressed in the `/living` AsiaLegacyPanel trail walker, reduced-motion/large-text friendly. Panel preview stores nothing.
- Tests: `shared/legacy-easter-eggs.test.ts` covers daily wrap, room coverage, chapters, 4444 patterns, achievements/karma, progress, capsule blocking, and parent controls.

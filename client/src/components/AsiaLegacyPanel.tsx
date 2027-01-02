/**
 * Asia language exchange preview + family legacy Easter egg.
 * Preview only: stores nothing, no live tutors, no payments, no rename.
 * Child-safe: no personal data about children, no loot/gambling mechanics.
 */
import { useState } from "react";
import { SkyCard } from "./SkyPrimitives";
import { TrustLabel } from "./Wave1Screens";
import { ASIA_LANGUAGES, aiTutorPlan, NAME_CANDIDATES } from "@shared/asia-language";
import {
  BLUE_TRAIL,
  dailyLegacyEgg,
  CHAPTER_CELEBRATIONS,
  DAD_LEGACY_LETTER,
  DAD_LETTERS,
  DAD_MILESTONES,
  DAD_MODE_DISCLOSURE,
  dadNoteForDay,
  eggCoverageAudit,
  gentleNextHint,
  KAYLEE_DEDICATION,
  legacyProgress,
  PERSON_TRAILS,
  progressMap,
  STARTER_EGGS,
  STORY_CHAPTERS,
} from "@shared/legacy-easter-eggs";

export function AsiaLegacyPanel() {
  const [revealed, setRevealed] = useState(false);
  const [visited, setVisited] = useState<string[]>([]);
  const egg = dailyLegacyEgg(Math.floor(Date.now() / 86400000));
  const plan = aiTutorPlan("zh-Hans", "beginner", 15);
  const progress = legacyProgress(revealed ? [egg.id] : [], visited);
  const [dadOpen, setDadOpen] = useState(false);
  const coverage = eggCoverageAudit();
  const dadNote = dadNoteForDay(Math.floor(Date.now() / 86400000));
  return (
    <SkyCard label="Asia language exchange and family legacy">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0 }}>Language exchange · Asia bridge</h2>
        <TrustLabel />
      </header>
      <p>
        Preview: 50/50 peer exchange plus a disclosed HOPE AI tutor. Mandarin
        (Simplified and Traditional), English, Japanese, Korean, Vietnamese,
        and Thai. Nothing is stored, no live tutors or payments yet, and any
        future name change needs owner approval and trademark checks first —
        candidates like {NAME_CANDIDATES[0].name} are research only.
      </p>
      <ul aria-label="Languages" style={{ display: "flex", flexWrap: "wrap", gap: 8, listStyle: "none", padding: 0 }}>
        {ASIA_LANGUAGES.map((l) => (
          <li key={l.code} style={{ border: "1px solid rgba(255,255,255,.18)", borderRadius: 999, padding: "6px 12px" }}>
            {l.name}
          </li>
        ))}
      </ul>
      <p>
        Example tutor plan: {plan.dailyMinutes} minutes a day, focus on{" "}
        {plan.focus.join(", ")}. AI is disclosed, with no guaranteed scores
        or fluency timelines.
      </p>
      <div style={{ marginTop: 16, borderTop: "1px solid rgba(255,255,255,.12)", paddingTop: 16 }}>
        <h3 style={{ margin: "0 0 6px" }}>A hidden thread of blue 💙</h3>
        <p style={{ margin: 0 }}>
          Built with love, for family, for the future. Follow the blue,
          let HOPE teach, and remember 4444.
        </p>
        <p style={{ margin: "8px 0 0" }}>
          💙 {KAYLEE_DEDICATION.title}: {KAYLEE_DEDICATION.message}
        </p>
        <p aria-live="polite" style={{ minHeight: 24 }}>
          {revealed ? egg.reveal : `Today's hint: ${egg.hint}`}
        </p>
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          aria-expanded={revealed}
          style={{ minHeight: 44, padding: "10px 18px", borderRadius: 999 }}
        >
          {revealed ? "Hide today's egg" : "Reveal today's egg"}
        </button>

        <div style={{ marginTop: 16 }}>
          <h4 style={{ margin: "0 0 6px" }}>Walk the blue trail (preview, stores nothing)</h4>
          <p style={{ margin: "0 0 8px" }} aria-live="polite">
            {progress.roomsVisited}/{progress.roomsTotal} rooms · chapters{" "}
            {progress.chaptersUnlocked.join(", ") || "none yet"} · {progress.karma} karma.
            Next hint: {progress.nextHint}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {BLUE_TRAIL.map((t) => {
              const on = visited.includes(t.room);
              return (
                <button
                  key={t.room}
                  type="button"
                  aria-pressed={on}
                  title={t.clue}
                  onClick={() =>
                    setVisited((v) => (on ? v.filter((r) => r !== t.room) : [...v, t.room]))
                  }
                  style={{ minHeight: 44, padding: "10px 14px", borderRadius: 999 }}
                >
                  {on ? "💙 " : ""}{t.room}
                </button>
              );
            })}
          </div>
          <ol aria-label="Story chapters" style={{ margin: "12px 0 0", paddingLeft: 20 }}>
            {STORY_CHAPTERS.map((c) => (
              <li key={c.chapter}>
                Chapter {c.chapter}: {c.title} — {c.theme}
                {progress.chaptersUnlocked.includes(c.chapter) ? " (unlocked)" : ""}
              </li>
            ))}
          </ol>
          <div style={{ marginTop: 16 }}>
            <h4 style={{ margin: "0 0 6px" }}>✨ Start easy: blue sparkles</h4>
            <p style={{ margin: 0 }} aria-live="polite">{gentleNextHint(visited, revealed ? [egg.id] : [])}</p>
            <p style={{ margin: "6px 0 0" }}>
              {STARTER_EGGS.length} starter sparkles, one per room — big, obvious,
              meant to be found in your first minute. Then HOPE-guided clues,
              then deep hidden ones for explorers.
            </p>
            <h4 style={{ margin: "14px 0 6px" }}>💙 Person trails</h4>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {PERSON_TRAILS.map((p) => (
                <li key={p.person}>
                  {p.person} · {p.symbol} — {p.theme} ({p.clues.length} clues: starter, guided, deep)
                </li>
              ))}
            </ul>
            <h4 style={{ margin: "14px 0 6px" }}>🗺️ Progress map</h4>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {progressMap(visited).map((m) => (
                <li key={m.room}>
                  {m.visited ? "💙" : "○"} {m.room} — starter sparkle
                  {m.personClues.length ? ` · ${m.personClues.join(", ")}` : ""}
                </li>
              ))}
            </ul>
            {progress.chaptersUnlocked.length > 0 && (
              <p style={{ margin: "12px 0 0" }} aria-live="polite">
                🎉 {CHAPTER_CELEBRATIONS[progress.chaptersUnlocked.length - 1].celebration}
              </p>
            )}
          </div>

          <div style={{ marginTop: 16, borderTop: "1px solid rgba(255,255,255,.12)", paddingTop: 16 }}>
            <h4 style={{ margin: "0 0 6px" }}>💙 Dad Mode — letters that stay</h4>
            <p style={{ margin: 0 }}>{DAD_MODE_DISCLOSURE}</p>
            <p style={{ margin: "8px 0 0" }} aria-live="polite">Today's dad note: {dadNote}</p>
            <p style={{ margin: "6px 0 0" }}>
              {coverage.totalFindable} findable eggs, letters, lessons, and milestones
              across {coverage.rooms} rooms — starter, guided, and deep — enough
              discovery for years. Preview stores nothing; a trusted guardian
              stays in charge, and there are no public kid profiles.
            </p>
            <button
              type="button"
              onClick={() => setDadOpen((v) => !v)}
              aria-expanded={dadOpen}
              style={{ minHeight: 44, padding: "10px 18px", borderRadius: 999, marginTop: 10 }}
            >
              {dadOpen ? "Close Dad's letter" : "Open Dad's letter"}
            </button>
            {dadOpen && (
              <div aria-live="polite">
                <h5 style={{ margin: "12px 0 6px" }}>{DAD_LEGACY_LETTER.title}</h5>
                {DAD_LEGACY_LETTER.lines.map((line) => (
                  <p key={line} style={{ margin: "6px 0" }}>{line}</p>
                ))}
                <h5 style={{ margin: "14px 0 6px" }}>Letters on each blue thread</h5>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {DAD_LETTERS.map((l) => (
                    <li key={l.person}>{l.title}</li>
                  ))}
                </ul>
                <h5 style={{ margin: "14px 0 6px" }}>For life's milestones</h5>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {DAD_MILESTONES.map((m) => (
                    <li key={m.id}><strong>{m.label}:</strong> {m.note}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <p style={{ margin: "12px 0 0" }}>
            Child-safe by design: no kid personal data, no public kid profiles,
            parent controls in charge, clues are text-first (never color-only),
            and eggs reward curiosity and kindness with story and karma only —
            no loot, gambling, timers, or dark patterns.
          </p>
        </div>
      </div>
    </SkyCard>
  );
}

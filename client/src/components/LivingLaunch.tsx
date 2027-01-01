import { useState } from "react";
import { SkyButton, SkyCard } from "./SkyPrimitives";
import { firstSixtySeconds, hopeBrief, livingFayettevilleMap, agentWorkFeed, karmaCelebration, SKYLER_STORY_BEATS } from "@shared/living-launch";

/**
 * Living launch experience screen (simulation).
 * Cinematic first 60 seconds with reduced-motion and large-text support,
 * HOPE brief, living Fayetteville map, disclosed agent work, karma moment.
 * Route in app shell as follow-up; data shape mirrors livingLaunch router.
 */
export function LivingLaunch() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [step, setStep] = useState(0);
  const profile = { name: "Skyler", city: "Fayetteville", interests: ["chess", "learning"], goal: "build good things", reducedMotion, largeText };
  const beats = firstSixtySeconds(profile);
  const beat = beats[Math.min(step, beats.length - 1)];
  const brief = hopeBrief(profile);
  const celebration = karmaCelebration(10, reducedMotion);
  const fontScale = largeText ? 1.25 : 1;
  return (
    <main aria-label="Living launch experience" style={{ fontSize: `${fontScale}rem`, display: "grid", gap: 16 }}>
      <SkyCard label="First 60 seconds">
        <p>Simulation · testnet only</p>
        <h1>{beat.title}</h1>
        <p>{beat.body}</p>
        <p>{beat.atSecond}s / 60s · motion: {beat.motion}</p>
        <SkyButton onClick={() => setStep((s) => Math.min(s + 1, beats.length - 1))}>Continue</SkyButton>{" "}
        <SkyButton variant="ghost" onClick={() => setReducedMotion((v) => !v)}>{reducedMotion ? "Motion: reduced" : "Reduce motion"}</SkyButton>{" "}
        <SkyButton variant="ghost" onClick={() => setLargeText((v) => !v)}>{largeText ? "Text: large" : "Large text"}</SkyButton>
      </SkyCard>
      <SkyCard label="HOPE brief">
        <h2>{brief.greeting}</h2>
        {brief.lines.map((l) => <p key={l}>{l}</p>)}
      </SkyCard>
      <SkyCard label="Living Fayetteville map">
        <h2>Fayetteville is alive (simulation)</h2>
        {livingFayettevilleMap().map((m) => <p key={m.id}><strong>{m.place}</strong> — {m.activity}</p>)}
      </SkyCard>
      <SkyCard label="Agent work">
        <h2>Agents working for you</h2>
        {agentWorkFeed().map((a) => <p key={a.receipt}>{a.agent} {a.disclosure}: {a.task} ({a.status})</p>)}
      </SkyCard>
      <SkyCard label="Story and karma">
        {SKYLER_STORY_BEATS.map((s) => <p key={s}>{s}</p>)}
        <p>{celebration.headline}</p>
      </SkyCard>
    </main>
  );
}

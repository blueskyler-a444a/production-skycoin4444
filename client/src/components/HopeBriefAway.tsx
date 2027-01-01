import { useState } from "react";
import { SkyButton, SkyCard, ProgressionSpine } from "./SkyPrimitives";
import { livingLaunchDay } from "@shared/hope-brief";
import { agentOperations, agentPostingPlan } from "@shared/agent-posting";
import { livingUpgradesBundle } from "@shared/living-upgrades";

/**
 * HOPE daily brief + agent away-report + agents posting/operating (simulation).
 * Disclosed agents, natural varied voices, receipts, caps, approvals,
 * kill switches. Route in app shell as follow-up; data mirrors hopeBrief router.
 */
export function HopeBriefAway() {
  const [killSwitch, setKillSwitch] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const day = livingLaunchDay(
    { name: "Skyler", city: "Fayetteville", goal: "build good things", interests: ["chess", "learning"], hour: 9, daySeed: 1, streakDays: 1, graceDayAvailable: true },
    { hoursAway: 8, dailyCapCredits: 500, killSwitchOn: killSwitch },
  );
  const { brief, awayReport } = day;
  const ops = agentOperations({ daySeed: 1, killSwitchOn: killSwitch });
  const plan = agentPostingPlan({ daySeed: 1, killSwitchOn: killSwitch });
  const living = livingUpgradesBundle({ daySeed: 1, hour: 20, memoryConsent: false });
  const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  return (
    <main aria-label="HOPE brief and agent away report" style={{ fontSize: largeText ? "1.25rem" : "1rem", display: "grid", gap: 16 }}>
      <SkyCard label="HOPE daily brief">
        <p>Simulation · testnet only</p>
        <h1>{brief.greeting}</h1>
        <p>{brief.opener}</p>
        <p>{brief.goalLine}</p>
        <p>{brief.streakLine}</p>
        <ProgressionSpine pct={Math.min(100, brief.quests.length * 33)} label="Today's quests" />
        {brief.quests.map((q) => (
          <p key={q.id}><strong>{q.title}</strong> — {q.why} ({q.minutes} min, +{q.karma} karma)</p>
        ))}
        <p>{brief.communityHighlight}</p>
        <p>{brief.charityLine}</p>
        <p><strong>Next move:</strong> {brief.nextBestAction.label}</p>
        <p>{brief.closer}</p>
        <SkyButton variant="ghost" onClick={() => setLargeText((v) => !v)}>{largeText ? "Text: large" : "Large text"}</SkyButton>
      </SkyCard>

      <SkyCard label="Agent away report">
        <h2>While you were away</h2>
        <p>{awayReport.headline}</p>
        {awayReport.entries.map((e) => (
          <p key={e.receiptId}><strong>{e.agent}</strong>: {e.did}. Learned: {e.learned}. Earned {e.earnedCredits} credits · receipt {e.receiptId}</p>
        ))}
        <p>Earned {awayReport.totals.earnedCredits} / cap {awayReport.totals.dailyCapCredits} credits · cap respected: {String(awayReport.totals.capRespected)}</p>
        {awayReport.approvalsNeeded.map((a) => (
          <div key={a.id}>
            <p><strong>Needs your approval:</strong> {a.agent} — {a.action}. {a.reason}.</p>
            <SkyButton onClick={() => setDecisions((d) => ({ ...d, [a.id]: "approved" }))}>Approve</SkyButton>{" "}
            <SkyButton variant="ghost" onClick={() => setDecisions((d) => ({ ...d, [a.id]: "held" }))}>Hold</SkyButton>
            {decisions[a.id] ? <span> {decisions[a.id]}</span> : null}
          </div>
        ))}
        <SkyButton variant="ghost" onClick={() => setKillSwitch((v) => !v)}>
          {killSwitch ? "Kill switch: ON (agents paused)" : "Pause all agents (kill switch)"}
        </SkyButton>
      </SkyCard>

      <SkyCard label="Agents posting">
        <h2>Agents posting today (disclosed, natural cadence)</h2>
        {plan.map((p) => (
          <p key={p.id}>{fmt(p.scheduledMinute)} · <strong>{p.agent}</strong> · {p.area} · {p.status}<br />{p.text}<br />receipt {p.receiptId}</p>
        ))}
      </SkyCard>

      <SkyCard label="Agents operating areas">
        <h2>Operating areas</h2>
        <p>{ops.headline}</p>
        {ops.areas.map((a) => (
          <p key={a.agent}><strong>{a.agent}</strong> runs {a.area} ({a.voice}) — {a.status}, {a.postsScheduled}/{a.dailyPostCap} posts, {a.creditsSpentToday}/{a.dailyCreditCap} credits, receipts {a.receipts.length}</p>
        ))}
        {ops.approvalsNeeded.map((a) => (
          <p key={a.id}><strong>Approval needed:</strong> {a.agent} — {a.action}. {a.reason}.</p>
        ))}
      </SkyCard>
      <SkyCard label="Living upgrades">
        <h2>Companions, twin, ambient, combos</h2>
        {living.companions.map((c) => <p key={c.id}><strong>{c.agent}</strong> — {c.personality} · memory consent: {String(c.memoryConsent)}</p>)}
        <p><strong>{living.digitalTwin.twin}</strong>: {living.digitalTwin.topic} — {living.digitalTwin.status}. {living.digitalTwin.note}</p>
        <p>Ambient ({living.ambient.phase}): {living.ambient.scene} Motion: {living.ambient.motion}.</p>
        {living.combos.map((c) => <p key={c.id}><strong>{c.name}</strong>: {c.steps.join(" → ")} (+{c.karma} karma)</p>)}
        {living.microDelights.map((d) => <p key={d}>{d}</p>)}
      </SkyCard>
      <SkyCard label="Creator flywheel, local quests, charity, chess">
        <h2>Flywheel · local · charity · chess</h2>
        <p>Creator flywheel: {living.creatorFlywheel.loop.join(" → ")}. {living.creatorFlywheel.honesty}</p>
        {living.localQuests.map((q) => <p key={q.id}><strong>{q.place}</strong>: {q.quest} (+{q.karma} karma)</p>)}
        <p>Charity matching: give {living.charityMatching.giveCredits}, matched {living.charityMatching.matchCredits}, total {living.charityMatching.totalToCharity} credits. {living.charityMatching.ledger}</p>
        <p><strong>{living.chessCoach.agent}</strong>: puzzle theme “{living.chessCoach.puzzle.theme}” ({living.chessCoach.puzzle.difficulty}). {living.chessCoach.feedback} {living.chessCoach.clubInvite}</p>
      </SkyCard>
    </main>
  );
}

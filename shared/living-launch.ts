/**
 * Living launch experience: cinematic first 60 seconds, HOPE personalized
 * brief, living Fayetteville map activity, visible disclosed agent work,
 * karma celebration, Skyler story beats, activation funnel.
 * Simulation/testnet only. No gambling, pumping, fake engagement,
 * mainnet, payments, or custody. Agent activity is disclosed simulation,
 * never presented as real users.
 */
export const LAUNCH_TRUST_LABEL = "simulation" as const;

export interface LaunchProfile { name: string; city: string; interests: string[]; goal: string; reducedMotion: boolean; largeText: boolean; }
export interface LaunchBeat { id: string; atSecond: number; title: string; body: string; motion: "cinematic" | "gentle" | "static"; }
export interface MapPin { id: string; place: string; kind: "chess" | "business" | "charity" | "creator" | "learning"; activity: string; simulated: true; }
export interface AgentWorkItem { agent: string; disclosure: "(AI agent)"; task: string; status: "working" | "needs-approval" | "done"; receipt: string; }
export interface FunnelEvent { step: string; atSecond: number; }

export const SKYLER_STORY_BEATS = [
  "Skyler, Fayetteville dad, chess player, founder, builder.",
  "Building in Fayetteville, Arkansas, showing up every day.",
  "Build good things, be present for my kids, connect with good people.",
] as const;

export function firstSixtySeconds(p: LaunchProfile): LaunchBeat[] {
  const motion = p.reducedMotion ? "static" : "cinematic";
  const name = p.name.trim() || "friend";
  return [
    { id: "welcome", atSecond: 0, title: `Welcome, ${name}`, body: `HOPE here. Your goal: ${p.goal}. Let's make the first minute count.`, motion },
    { id: "secure", atSecond: 8, title: "Your identity, secured", body: "Passkey and recovery guardians, explained in plain words.", motion: p.reducedMotion ? "static" : "gentle" },
    { id: "interests", atSecond: 18, title: "Pick what you love", body: p.interests.length ? `Starting with ${p.interests.join(", ")}.` : "Chess, learning, creating, giving, local life.", motion: p.reducedMotion ? "static" : "gentle" },
    { id: "map", atSecond: 30, title: `${p.city} is alive`, body: "Chess meetups, local businesses, charity, creators, learning, on one living map (simulation).", motion },
    { id: "agents", atSecond: 42, title: "Agents working for you", body: "Disclosed AI agents handle routine work. Big decisions wait for your approval.", motion: p.reducedMotion ? "static" : "gentle" },
    { id: "karma", atSecond: 52, title: "First karma earned", body: "You showed up. That counts here. Grace-day streak started.", motion },
    { id: "next", atSecond: 60, title: "Your next best action", body: hopeNextBestAction(p).label, motion: "static" },
  ];
}

export function hopeBrief(p: LaunchProfile): { greeting: string; lines: string[]; trustLabel: typeof LAUNCH_TRUST_LABEL } {
  return {
    greeting: `Morning, ${p.name.trim() || "friend"}. HOPE brief for ${p.city}.`,
    lines: [
      `Goal focus: ${p.goal}.`,
      "Three quests today, grace streak protected, no punitive loss.",
      "Agents did routine work overnight; anything critical waits for you.",
      "Local: chess, creators, charity and learning activity on the living map (simulation).",
    ],
    trustLabel: LAUNCH_TRUST_LABEL,
  };
}

export function hopeNextBestAction(p: LaunchProfile): { label: string; area: string; why: string } {
  const i = p.interests.map((x) => x.toLowerCase());
  if (i.includes("chess")) return { label: "Join a chess puzzle rush", area: "SkyGaming", why: "Matches your interest, earns karma, two minutes." };
  if (i.includes("learning")) return { label: "Start a SkySchool lesson", area: "SkySchool", why: "Progress toward your goal, teach-back included." };
  if (i.includes("giving") || i.includes("charity")) return { label: "See today's charity match", area: "Charity", why: "Transparent ledger, simulated credits." };
  return { label: "Say hello in SkyCommunity", area: "SkyCommunity", why: "People first; connection is the heartbeat." };
}

export function livingFayettevilleMap(): MapPin[] {
  return [
    { id: "chess", place: "Fayetteville chess meetup", kind: "chess", activity: "Casual boards and puzzle rush (simulation)", simulated: true },
    { id: "business", place: "Local business spotlight", kind: "business", activity: "NWA maker featured in Shop (simulation)", simulated: true },
    { id: "charity", place: "Charity match board", kind: "charity", activity: "Matched giving, public ledger (simulation)", simulated: true },
    { id: "creator", place: "Creator corner", kind: "creator", activity: "New Dream Studio drops (simulation)", simulated: true },
    { id: "learning", place: "SkySchool study circle", kind: "learning", activity: "Language exchange room open (simulation)", simulated: true },
  ];
}

export function agentWorkFeed(): AgentWorkItem[] {
  return [
    { agent: "HOPE concierge", disclosure: "(AI agent)", task: "Prepared your daily brief", status: "done", receipt: "receipt:launch-brief" },
    { agent: "Marketplace curator", disclosure: "(AI agent)", task: "Checked new listings for scams", status: "working", receipt: "receipt:launch-curator" },
    { agent: "Charity auditor", disclosure: "(AI agent)", task: "Verified charity ledger entries", status: "done", receipt: "receipt:launch-charity" },
    { agent: "Moderation assistant", disclosure: "(AI agent)", task: "Flagged a post for human review", status: "needs-approval", receipt: "receipt:launch-mod" },
  ];
}

export function karmaCelebration(karma: number, reducedMotion: boolean): { headline: string; animation: "burst" | "fade" | "none"; karma: number } {
  if (!Number.isFinite(karma) || karma < 0) throw new Error("karma must be a non-negative number");
  return { headline: karma > 0 ? `+${karma} karma. Showing up counts.` : "Your streak is protected by a grace day.", animation: reducedMotion ? "fade" : "burst", karma };
}

export function activationFunnel(events: FunnelEvent[]): { steps: string[]; completed: number; completionPct: number; withinSixtySeconds: boolean } {
  const steps = ["welcome", "secure", "interests", "map", "agents", "karma", "next"];
  const seen = new Set(events.map((e) => e.step));
  const completed = steps.filter((s) => seen.has(s)).length;
  const last = events.length ? Math.max(...events.map((e) => e.atSecond)) : 0;
  return { steps, completed, completionPct: Math.round((completed / steps.length) * 100), withinSixtySeconds: completed === steps.length && last <= 60 };
}

export function launchAudit(): string[] {
  const errs: string[] = [];
  const beats = firstSixtySeconds({ name: "Skyler", city: "Fayetteville", interests: ["chess"], goal: "build", reducedMotion: true, largeText: true });
  if (beats.some((b) => b.motion === "cinematic")) errs.push("reduced motion not honored");
  if (agentWorkFeed().some((a) => a.disclosure !== "(AI agent)")) errs.push("undisclosed agent");
  if (livingFayettevilleMap().some((m) => !m.simulated)) errs.push("map pin not labeled simulation");
  if (beats[beats.length - 1].atSecond !== 60) errs.push("flow must end at 60s");
  return errs;
}

export const LAUNCH_GUARDRAILS = { simulationOnly: true, gambling: false, pumping: false, fakeEngagement: false, mainnet: false, payments: false, custody: false } as const;

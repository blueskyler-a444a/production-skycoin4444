/**
 * SkyLive deep — domain logic + phased infra design.
 *
 * Honest status: this is tested domain logic and design, NOT a deployed
 * streaming service. No ingest/transcoding/CDN is provisioned here.
 * Simulated credits only; tips/tickets never real money in this layer.
 * Agents (commentators, moderators, highlight editors) always labeled.
 */
import { createHash } from "node:crypto";
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export const SKYLIVE_STATUS = {
  implemented: "domain logic in shared/sky-live.ts",
  tested: "shared/sky-live.test.ts",
  deployed: "no — no ingest/transcoding/CDN provisioned by this PR",
  operational: "no — phased infra plan below; verify before claiming live",
} as const;

/* ---------- Transport: WebRTC low-latency + HLS scale ---------- */

export function transportPlan(input: { viewers: number; interactive: boolean; latencyBudgetMs: number }) {
  const webrtc = input.interactive || input.latencyBudgetMs < 1000 || input.viewers <= 500;
  return {
    primary: webrtc ? "WebRTC (SFU) for sub-second interactive rooms" : "HLS (CDN) for large audiences",
    fallback: webrtc ? "HLS rendition for overflow spectators" : "WebRTC stage for hosts/guests only",
    targetLatencyMs: webrtc ? 400 : 6000,
    note: "Hosts/guests always WebRTC; audience scales on HLS. Design target, not a measured claim.",
  };
}

export type Rendition = { label: string; width: number; height: number; bitrateKbps: number };
export const ABR_LADDER: Rendition[] = [
  { label: "1080p", width: 1920, height: 1080, bitrateKbps: 6000 },
  { label: "720p", width: 1280, height: 720, bitrateKbps: 3500 },
  { label: "480p", width: 854, height: 480, bitrateKbps: 1500 },
  { label: "360p", width: 640, height: 360, bitrateKbps: 800 },
  { label: "audio-only", width: 0, height: 0, bitrateKbps: 96 },
];

export function abrSelect(input: { downlinkKbps: number; lowPowerMode: boolean; audioOnlyPreferred: boolean }): Rendition {
  if (input.audioOnlyPreferred) return ABR_LADDER[ABR_LADDER.length - 1]!;
  const budget = input.downlinkKbps * (input.lowPowerMode ? 0.5 : 0.8);
  return ABR_LADDER.find((r) => r.bitrateKbps <= budget) ?? ABR_LADDER[ABR_LADDER.length - 1]!;
}

export function simulcastPlan(input: { sourceBitrateKbps: number; layers?: number }) {
  const layers = clamp(input.layers ?? 3, 1, 3);
  const fractions = [1, 0.45, 0.18].slice(0, layers);
  return {
    layers: fractions.map((f, i) => ({ layer: i, bitrateKbps: Math.round(input.sourceBitrateKbps * f) })),
    note: "Publisher sends simulcast layers; SFU forwards per-viewer layer by bandwidth (no server transcode for live path).",
  };
}

/* ---------- Creator go-live ---------- */

export type StreamKind = "creator" | "games-spectating" | "live-class" | "language-room" | "charity-telethon" | "event";
export type StreamSession = {
  id: string; hostId: string; title: string; kind: StreamKind;
  visibility: "public" | "private" | "ticketed";
  ticketCredits: number; scheduledAt: number | null; status: "scheduled" | "live" | "ended";
  coHosts: string[]; guests: string[]; shopShelfSkus: string[];
};

export function createStream(input: Omit<StreamSession, "id" | "status">): StreamSession {
  if (input.visibility === "ticketed" && input.ticketCredits <= 0) throw new Error("Ticketed streams need a positive simulated-credit price.");
  if (input.visibility !== "ticketed" && input.ticketCredits !== 0) throw new Error("Only ticketed streams carry a ticket price.");
  if (input.coHosts.length > 4) throw new Error("Max 4 co-hosts.");
  return { ...input, id: `live:${sha256(`${input.hostId}:${input.title}:${input.scheduledAt ?? 0}`).slice(0, 12)}`, status: input.scheduledAt ? "scheduled" : "live" };
}

export function streamAccess(stream: StreamSession, viewer: { userId: string; personhoodVerified: boolean; ticketPaidCredits: number; invited: boolean }) {
  if (stream.status === "ended") return { allowed: false, reason: "Stream ended; watch the replay." };
  if (viewer.userId === stream.hostId || stream.coHosts.includes(viewer.userId)) return { allowed: true, role: "stage" as const };
  if (stream.visibility === "private" && !viewer.invited) return { allowed: false, reason: "Private session; invitation required." };
  if (stream.visibility === "ticketed" && viewer.ticketPaidCredits < stream.ticketCredits) return { allowed: false, reason: `Ticket is ${stream.ticketCredits} simulated credits.` };
  return { allowed: true, role: "audience" as const, chat: viewer.personhoodVerified ? "on" : "read-only until personhood verified (raid protection)" };
}

export function sceneLayout(input: { screenShare: boolean; guestCount: number; overlay: "none" | "lower-third" | "shop-shelf" | "charity-total" }) {
  return {
    layout: input.screenShare ? "screen-share-large + camera strip" : input.guestCount > 0 ? "grid" : "solo",
    overlay: input.overlay,
    captions: "live captions on by default; translation selectable",
    note: "Overlays never obscure captions; shop shelf and charity total are dismissible.",
  };
}

export function tipSplit(input: { tipCredits: number }) {
  if (input.tipCredits <= 0 || input.tipCredits > 500) throw new Error("Tips are 1..500 simulated credits (cap prevents whale distortion).");
  const creator = Math.floor(input.tipCredits * 0.8);
  const charity = Math.floor(input.tipCredits * 0.1);
  return { creator, charity, platform: input.tipCredits - creator - charity, note: "Simulated credits; payouts disabled until legal/payment verification." };
}

/* ---------- Audience: chat, polls, Q&A, captions ---------- */

export function chatGate(input: {
  personhoodVerified: boolean; accountAgeDays: number; messagesLastMinute: number;
  slowModeSec: number; raidMode: boolean; followerOnly: boolean; isFollower: boolean;
}) {
  if (input.raidMode && (!input.personhoodVerified || input.accountAgeDays < 7)) return { allowed: false, reason: "Raid protection: verified, established accounts only right now." };
  if (!input.personhoodVerified) return { allowed: false, reason: "Verify personhood to chat (no government ID)." };
  if (input.followerOnly && !input.isFollower) return { allowed: false, reason: "Follower-only chat is on." };
  if (input.slowModeSec > 0 && input.messagesLastMinute >= Math.floor(60 / input.slowModeSec)) return { allowed: false, reason: `Slow mode: one message per ${input.slowModeSec}s.` };
  return { allowed: true, reason: "ok" };
}

export class LivePoll {
  private votes = new Map<string, number>();
  readonly question: string;
  readonly options: string[];
  constructor(question: string, options: string[]) {
    if (options.length < 2 || options.length > 6) throw new Error("Polls need 2..6 options.");
    this.question = question;
    this.options = options;
  }
  vote(userId: string, optionIndex: number) {
    if (optionIndex < 0 || optionIndex >= this.options.length) throw new Error("Bad option.");
    this.votes.set(userId, optionIndex); // one person, one vote; changing allowed
    return this.results();
  }
  results() {
    const counts = this.options.map((option, i) => ({ option, votes: [...this.votes.values()].filter((v) => v === i).length }));
    const total = this.votes.size;
    return { question: this.question, total, counts: counts.map((c) => ({ ...c, pct: total ? Math.round((c.votes / total) * 100) : 0 })) };
  }
}

export function qaQueue(questions: Array<{ id: string; text: string; upvotes: number; answered: boolean; flagged: boolean }>) {
  return questions.filter((q) => !q.answered && !q.flagged).sort((a, b) => b.upvotes - a.upvotes);
}

export function captionPlan(input: { spokenLanguage: string; viewerLanguage: string; lowPowerMode: boolean }) {
  return {
    captions: true,
    translation: input.spokenLanguage === input.viewerLanguage ? "not needed" : `live ${input.spokenLanguage}->${input.viewerLanguage} captions (HOPE, labeled AI)`,
    mode: input.lowPowerMode ? "audio + captions, video paused (low-power)" : "video + captions",
    pip: "picture-in-picture supported; captions stay visible in PiP",
  };
}

/* ---------- Recording, replay, clips, HOPE highlights ---------- */

export function replayChapters(markers: Array<{ atSec: number; label: string; kind: "manual" | "hope-highlight" | "poll" | "qa" }>) {
  return [...markers].sort((a, b) => a.atSec - b.atSec).map((m) => ({
    ...m, timestamp: `${Math.floor(m.atSec / 60)}:${String(m.atSec % 60).padStart(2, "0")}`,
    label: m.kind === "hope-highlight" ? `${m.label} (HOPE highlight, labeled AI)` : m.label,
  }));
}

export function clipPolicy(input: { streamKind: StreamKind; hostAllowsClips: boolean; containsKids: boolean }) {
  return {
    clipsAllowed: input.hostAllowsClips && !input.containsKids,
    reason: input.containsKids ? "Clips disabled when kids are on stream." : input.hostAllowsClips ? "Host allows clips; attribution + link back required." : "Host disabled clips.",
    retention: "Replays retained per host setting; delete/export anytime (data portability).",
  };
}

export function hopeHighlights(input: { chatMessagesPerMinute: number[]; reactionPeaks: number[] }) {
  const peaks = input.chatMessagesPerMinute
    .map((rate, minute) => ({ minute, rate, reactions: input.reactionPeaks[minute] ?? 0 }))
    .filter((p) => p.rate >= 50 || p.reactions >= 100)
    .map((p) => ({ atSec: p.minute * 60, label: "Audience peak", kind: "hope-highlight" as const }));
  return { highlights: peaks, note: "HOPE proposes highlights from audience signals; host approves before publishing." };
}

/* ---------- Formats: games, classes, language, telethons ---------- */

export function charityTelethon(input: { goalCredits: number; raisedCredits: number; donors: number; matchingPoolCredits: number }) {
  const matched = Math.min(input.raisedCredits, input.matchingPoolCredits);
  const total = input.raisedCredits + matched;
  return {
    goalCredits: input.goalCredits, raisedCredits: input.raisedCredits, matchedCredits: matched, totalCredits: total,
    donors: input.donors, pctOfGoal: input.goalCredits ? Math.min(100, Math.round((total / input.goalCredits) * 100)) : 0,
    transparency: "Running total is hash-chained to the charity ledger; every simulated credit accounted; no cash handling here.",
  };
}

export function liveClassPlan(input: { subject: string; students: number; language: string }) {
  return {
    subject: input.subject, students: input.students,
    format: input.students > 100 ? "HLS lecture + WebRTC Q&A stage" : "WebRTC classroom",
    features: ["hand raise queue", "live polls", "captions + translation", "replay chapters", "SkySchool lesson link"],
    language: input.language,
  };
}

export function agentCommentator(input: { matchId: string; tone: "calm" | "excited" | "analytical" }) {
  return {
    commentator: "HOPE commentator (AI agent, labeled)",
    matchId: input.matchId, tone: input.tone,
    boundaries: "Describes play only; no betting odds, no wagering language, no impersonating human casters.",
  };
}

/* ---------- Safety & health ---------- */

/** Stream keys: design only — keys are hashed at rest, rotatable, scoped. */
export function streamKeyDesign(input: { hostId: string; rotatedAt: number }) {
  return {
    keyFingerprint: sha256(`streamkey:${input.hostId}:${input.rotatedAt}`).slice(0, 16),
    storage: "hashed at rest, never logged, shown once",
    rotation: "one-tap rotate; old key dies instantly",
    scope: "ingest only; cannot read account, wallet, or messages",
    leakResponse: "rotate + end stream + audit log entry + host notification",
  };
}

export function raidProtection(input: { joinsLastMinute: number; baselineJoinsPerMinute: number; flaggedRatio: number }) {
  const spike = input.baselineJoinsPerMinute > 0 && input.joinsLastMinute > input.baselineJoinsPerMinute * 5;
  const raid = spike && input.flaggedRatio > 0.2;
  return {
    raidSuspected: raid,
    actions: raid
      ? ["follower + personhood chat gate", "slow mode 30s", "hold links for review", "notify host + moderators", "appeal path stays open"]
      : ["normal moderation"],
  };
}

export function copyrightWorkflow(input: { matchedSeconds: number; streamSeconds: number; repeatStrikes: number }) {
  const ratio = input.streamSeconds ? input.matchedSeconds / input.streamSeconds : 0;
  return {
    action: ratio > 0.5 ? "mute matched segment + notify host" : ratio > 0.1 ? "flag for review; replay segment muted pending appeal" : "log only",
    strikes: input.repeatStrikes,
    appeal: "Host can appeal with license/ fair-use explanation; human review; transparent log.",
  };
}

export function streamHealth(input: { ingestBitrateKbps: number; droppedFramesPct: number; viewers: number; chatPerMinute: number; bufferEvents: number }) {
  const score = Math.round(clamp(100 - input.droppedFramesPct * 4 - input.bufferEvents * 2, 0, 100));
  return {
    healthScore: score,
    ingest: input.ingestBitrateKbps >= 3000 ? "strong" : input.ingestBitrateKbps >= 1200 ? "ok — 720p recommended" : "weak — drop to 480p/audio",
    viewers: input.viewers, chatPerMinute: input.chatPerMinute,
    advice: score < 60 ? "Lower bitrate, check uplink, enable low-power audience mode." : "Healthy.",
  };
}

/* ---------- Infra phases, cost, load ---------- */

export const SKYLIVE_INFRA_PHASES = [
  { phase: 1, name: "Rooms first", build: "WebRTC SFU for classes/language/co-host rooms; recording to object storage; captions.", scale: "hundreds concurrent", status: "designed" },
  { phase: 2, name: "HLS audience", build: "RTMP/SRT ingest, transcoding ladder, CDN HLS, replay/clips pipeline.", scale: "thousands concurrent", status: "designed" },
  { phase: 3, name: "Scale + cost", build: "Multi-region ingest, ABR everywhere, storage lifecycle, per-stream cost metering, load tests.", scale: "tens of thousands+", status: "designed" },
] as const;

export function streamCostEstimate(input: { viewers: number; hours: number; avgBitrateKbps: number; egressCostPerGb: number; transcodeCostPerHour: number }) {
  const gb = (input.avgBitrateKbps * 3600 * input.hours * input.viewers) / 8 / 1_000_000;
  const egress = gb * input.egressCostPerGb;
  const transcode = input.hours * input.transcodeCostPerHour;
  return {
    egressGb: Math.round(gb * 100) / 100,
    egressCost: Math.round(egress * 100) / 100,
    transcodeCost: Math.round(transcode * 100) / 100,
    totalCost: Math.round((egress + transcode) * 100) / 100,
    note: "Planning estimate with caller-supplied unit costs; measure real invoices before pricing anything.",
  };
}

export function loadPlan(input: { expectedPeakViewers: number }) {
  return {
    peak: input.expectedPeakViewers,
    strategy: input.expectedPeakViewers > 5000
      ? "HLS/CDN audience, WebRTC stage only, chat sharded by room, slow-mode defaults"
      : "WebRTC SFU rooms + HLS overflow, chat rate limits",
    tests: ["synthetic viewer ramp", "chat flood drill", "ingest failover", "replay pipeline backlog"],
  };
}

import { describe, expect, it } from "vitest";
import {
  SKYLIVE_STATUS, transportPlan, abrSelect, simulcastPlan, createStream, streamAccess,
  sceneLayout, tipSplit, chatGate, LivePoll, qaQueue, captionPlan, replayChapters,
  clipPolicy, hopeHighlights, charityTelethon, liveClassPlan, agentCommentator,
  streamKeyDesign, raidProtection, copyrightWorkflow, streamHealth,
  SKYLIVE_INFRA_PHASES, streamCostEstimate, loadPlan,
} from "./sky-live";

describe("SkyLive honest status + transport", () => {
  it("never claims deployed/operational", () => {
    expect(SKYLIVE_STATUS.deployed).toContain("no");
    expect(SKYLIVE_STATUS.operational).toContain("no");
  });
  it("WebRTC interactive, HLS scale, ABR + simulcast", () => {
    expect(transportPlan({ viewers: 50, interactive: true, latencyBudgetMs: 500 }).primary).toContain("WebRTC");
    expect(transportPlan({ viewers: 50000, interactive: false, latencyBudgetMs: 8000 }).primary).toContain("HLS");
    expect(abrSelect({ downlinkKbps: 10000, lowPowerMode: false, audioOnlyPreferred: false }).label).toBe("1080p");
    expect(abrSelect({ downlinkKbps: 10000, lowPowerMode: true, audioOnlyPreferred: true }).label).toBe("audio-only");
    expect(abrSelect({ downlinkKbps: 100, lowPowerMode: false, audioOnlyPreferred: false }).label).toBe("audio-only");
    expect(simulcastPlan({ sourceBitrateKbps: 6000 }).layers).toHaveLength(3);
  });
});

describe("creator go-live", () => {
  it("ticketed/private access, scenes, tips", () => {
    const s = createStream({ hostId: "skyler", title: "Chess night", kind: "games-spectating", visibility: "ticketed", ticketCredits: 25, scheduledAt: null, coHosts: [], guests: [], shopShelfSkus: ["SCH-CHESS-101"] });
    expect(s.status).toBe("live");
    expect(streamAccess(s, { userId: "fan", personhoodVerified: true, ticketPaidCredits: 0, invited: false }).allowed).toBe(false);
    expect(streamAccess(s, { userId: "fan", personhoodVerified: true, ticketPaidCredits: 25, invited: false }).allowed).toBe(true);
    expect(streamAccess(s, { userId: "skyler", personhoodVerified: true, ticketPaidCredits: 0, invited: false }).role).toBe("stage");
    expect(() => createStream({ hostId: "x", title: "t", kind: "creator", visibility: "public", ticketCredits: 10, scheduledAt: null, coHosts: [], guests: [], shopShelfSkus: [] })).toThrow();
    expect(sceneLayout({ screenShare: true, guestCount: 2, overlay: "charity-total" }).layout).toContain("screen-share");
    const tip = tipSplit({ tipCredits: 100 });
    expect(tip.creator + tip.charity + tip.platform).toBe(100);
    expect(() => tipSplit({ tipCredits: 10000 })).toThrow(/cap/);
  });
});

describe("audience", () => {
  it("chat gate, polls, Q&A, captions", () => {
    expect(chatGate({ personhoodVerified: false, accountAgeDays: 30, messagesLastMinute: 0, slowModeSec: 0, raidMode: false, followerOnly: false, isFollower: true }).allowed).toBe(false);
    expect(chatGate({ personhoodVerified: true, accountAgeDays: 30, messagesLastMinute: 10, slowModeSec: 30, raidMode: false, followerOnly: false, isFollower: true }).reason).toContain("Slow mode");
    const poll = new LivePoll("Next opening?", ["e4", "d4"]);
    poll.vote("a", 0); poll.vote("b", 0); poll.vote("a", 1);
    expect(poll.results().total).toBe(2);
    expect(qaQueue([{ id: "1", text: "q", upvotes: 5, answered: false, flagged: false }, { id: "2", text: "q2", upvotes: 9, answered: true, flagged: false }])).toHaveLength(1);
    expect(captionPlan({ spokenLanguage: "en", viewerLanguage: "es", lowPowerMode: true }).mode).toContain("low-power");
  });
});

describe("replay, formats, safety, infra", () => {
  it("chapters, clips, highlights, telethon, class, commentator", () => {
    expect(replayChapters([{ atSec: 125, label: "Peak", kind: "hope-highlight" }])[0]!.timestamp).toBe("2:05");
    expect(clipPolicy({ streamKind: "creator", hostAllowsClips: true, containsKids: true }).clipsAllowed).toBe(false);
    expect(hopeHighlights({ chatMessagesPerMinute: [10, 80], reactionPeaks: [0, 0] }).highlights).toHaveLength(1);
    const tele = charityTelethon({ goalCredits: 1000, raisedCredits: 400, donors: 50, matchingPoolCredits: 500 });
    expect(tele.totalCredits).toBe(800); expect(tele.transparency).toContain("hash-chained");
    expect(liveClassPlan({ subject: "chess", students: 500, language: "en" }).format).toContain("HLS");
    expect(agentCommentator({ matchId: "m1", tone: "analytical" }).boundaries).toContain("no betting odds");
  });
  it("keys, raid, copyright, health, cost, load", () => {
    expect(streamKeyDesign({ hostId: "skyler", rotatedAt: 1 }).storage).toContain("hashed");
    expect(raidProtection({ joinsLastMinute: 1000, baselineJoinsPerMinute: 10, flaggedRatio: 0.5 }).raidSuspected).toBe(true);
    expect(copyrightWorkflow({ matchedSeconds: 600, streamSeconds: 1000, repeatStrikes: 0 }).action).toContain("mute");
    expect(streamHealth({ ingestBitrateKbps: 6000, droppedFramesPct: 0, viewers: 100, chatPerMinute: 20, bufferEvents: 0 }).healthScore).toBe(100);
    expect(SKYLIVE_INFRA_PHASES).toHaveLength(3);
    expect(streamCostEstimate({ viewers: 1000, hours: 2, avgBitrateKbps: 3500, egressCostPerGb: 0.05, transcodeCostPerHour: 1 }).totalCost).toBeGreaterThan(0);
    expect(loadPlan({ expectedPeakViewers: 20000 }).strategy).toContain("HLS/CDN");
  });
});

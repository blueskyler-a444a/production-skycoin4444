export const GAMING_DAILY_CHALLENGES = [
  {
    id: "play-any",
    title: "Open the arcade",
    summary: "Finish any impact game today.",
    target: 1,
    kind: "plays" as const,
  },
  {
    id: "hit-milestone",
    title: "Hit a milestone",
    summary: "Reach an impact-game milestone score today.",
    target: 1,
    kind: "milestones" as const,
  },
  {
    id: "three-plays",
    title: "Triple session",
    summary: "Record three impact-game scores today.",
    target: 3,
    kind: "plays" as const,
  },
] as const;

export type GamingDailyChallengeId = (typeof GAMING_DAILY_CHALLENGES)[number]["id"];

export function utcDayStamp(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function fairnessMessage(clientSeed: string, nonce: number) {
  return `${clientSeed}:${nonce}`;
}

export function rollToDice(roll: number) {
  return (roll % 100) + 1;
}

export function rollToCoin(roll: number) {
  return roll % 2 === 0 ? "heads" : "tails";
}

export const WHEEL_SLOTS = ["charity", "retry", "boost", "charity", "miss", "win", "miss", "boost"] as const;

export function rollToWheel(roll: number) {
  return WHEEL_SLOTS[roll % WHEEL_SLOTS.length];
}

export function rollToRaffle(roll: number) {
  return roll % 1000;
}

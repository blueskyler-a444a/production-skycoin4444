import { createHash, randomBytes } from "node:crypto";

export function createServerSeed() {
  return randomBytes(32).toString("hex");
}

export function hashServerSeed(serverSeed: string) {
  return createHash("sha256").update(serverSeed).digest("hex");
}

export function drawProvablyFairWinner(input: {
  serverSeed: string;
  clientSeed: string;
  entryIds: number[];
}) {
  if (!input.serverSeed || !input.clientSeed) {
    throw new Error("Server seed and client seed are required for a Charity Date Raffle draw.");
  }
  if (input.entryIds.length === 0) {
    throw new Error("A Charity Date Raffle draw needs at least one ticket.");
  }
  const digest = createHash("sha256").update(`${input.serverSeed}:${input.clientSeed}`).digest("hex");
  const index = Number.parseInt(digest.slice(0, 8), 16) % input.entryIds.length;
  return {
    digest,
    index,
    winnerEntryId: input.entryIds[index]!,
    serverSeedHash: hashServerSeed(input.serverSeed),
  };
}

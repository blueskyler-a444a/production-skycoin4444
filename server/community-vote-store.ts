import { and, desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import {
  communityVoteBallots,
  communityVoteOptions,
  communityVotePolls,
  communityVoteProposals,
  communityVotePulseCards,
  communityVoteSettings,
} from "../drizzle/schema-extended";
import {
  COMMUNITY_VOTE_CATEGORIES,
  COMMUNITY_VOTE_DISCLAIMER,
  COMMUNITY_VOTE_MAX_OPTIONS,
  COMMUNITY_VOTE_MIN_OPTIONS,
  DEFAULT_PROPOSAL_REPUTATION,
  DEFAULT_TOKEN_WEIGHT_TABLE,
  DEFAULT_VOTER_CAP_SHARE,
  applyVoterCap,
  eligibilityReason,
  uncappedVotingPower,
  type CommunityVoteCategory,
  type TokenWeightTable,
  type VoteTokenBalances,
  type VotingPowerBreakdown,
} from "@shared/community-vote";
import { listLinkedWallets, readLinkedBalances, rememberBalanceCache } from "./wallets";
import { rateLimiter } from "./scaling-config";

export type VoteUser = {
  id: number;
  loginMethod?: string | null;
  emailVerifiedAt?: Date | string | null;
  createdAt?: Date | string | null;
  reputation?: number | null;
  xp?: number | null;
  role?: string | null;
  openId?: string | null;
};

type PollRow = {
  id: number;
  title: string;
  description: string;
  category: CommunityVoteCategory;
  status: "scheduled" | "open" | "closed";
  startsAt: Date;
  endsAt: Date;
  createdBy: number;
  proposalId: number | null;
  closedAt: Date | null;
  createdAt: Date;
};

type OptionRow = { id: number; pollId: number; label: string; sortOrder: number };
type BallotRow = {
  id: number;
  pollId: number;
  userId: number;
  optionId: number;
  snapshot: VotingPowerBreakdown;
  uncappedWeight: number;
  createdAt: Date;
  updatedAt: Date;
};
type ProposalRow = {
  id: number;
  userId: number;
  title: string;
  description: string;
  category: CommunityVoteCategory;
  options: string[];
  startsAt: Date;
  endsAt: Date;
  status: "pending" | "approved" | "rejected";
  reviewedBy: number | null;
  reviewNote: string | null;
  createdAt: Date;
};
type PulseCard = { id: number; pollId: number; title: string; body: string; href: string; createdAt: Date };
type SettingsRow = {
  capShare: number;
  proposalReputation: number;
  table: TokenWeightTable;
};

const memory = {
  settings: {
    capShare: DEFAULT_VOTER_CAP_SHARE,
    proposalReputation: DEFAULT_PROPOSAL_REPUTATION,
    table: { ...DEFAULT_TOKEN_WEIGHT_TABLE },
  } as SettingsRow,
  polls: [] as PollRow[],
  options: [] as OptionRow[],
  ballots: [] as BallotRow[],
  proposals: [] as ProposalRow[],
  cards: [] as PulseCard[],
  nextPoll: 1,
  nextOption: 1,
  nextBallot: 1,
  nextProposal: 1,
  nextCard: 1,
};

let balanceReader: typeof readLinkedBalances = readLinkedBalances;

export function setVoteBalanceReaderForTests(reader: typeof readLinkedBalances | null) {
  balanceReader = reader ?? readLinkedBalances;
}

export function resetCommunityVoteMemoryForTests() {
  memory.settings = {
    capShare: DEFAULT_VOTER_CAP_SHARE,
    proposalReputation: DEFAULT_PROPOSAL_REPUTATION,
    table: { ...DEFAULT_TOKEN_WEIGHT_TABLE },
  };
  memory.polls = [];
  memory.options = [];
  memory.ballots = [];
  memory.proposals = [];
  memory.cards = [];
  memory.nextPoll = 1;
  memory.nextOption = 1;
  memory.nextBallot = 1;
  memory.nextProposal = 1;
  memory.nextCard = 1;
}

function insertId(result: unknown): number {
  return Number((result as { insertId?: number; 0?: { insertId?: number } })?.[0]?.insertId
    ?? (result as { insertId?: number }).insertId
    ?? 0);
}

function asDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function pollStatus(poll: Pick<PollRow, "status" | "startsAt" | "endsAt" | "closedAt">, now = new Date()): PollRow["status"] {
  if (poll.closedAt || poll.status === "closed") return "closed";
  if (now.getTime() >= poll.endsAt.getTime()) return "closed";
  if (now.getTime() < poll.startsAt.getTime()) return "scheduled";
  return "open";
}

function cleanOptions(options: string[]): string[] {
  const cleaned = options.map((option) => option.trim()).filter(Boolean);
  if (cleaned.length < COMMUNITY_VOTE_MIN_OPTIONS || cleaned.length > COMMUNITY_VOTE_MAX_OPTIONS) {
    throw new Error("Polls need 2 to 6 options.");
  }
  return cleaned;
}

function cleanCategory(category: string): CommunityVoteCategory {
  if (!COMMUNITY_VOTE_CATEGORIES.includes(category as CommunityVoteCategory)) {
    throw new Error("Category must be features, charity, games, or events.");
  }
  return category as CommunityVoteCategory;
}

async function loadSettings(): Promise<SettingsRow> {
  const db = await getDb();
  if (db) {
    try {
      const [row] = await db.select().from(communityVoteSettings).where(eq(communityVoteSettings.id, 1)).limit(1);
      if (row) {
        return {
          capShare: row.capShareBps / 10_000,
          proposalReputation: row.proposalReputation,
          table: {
            SKY444T: Number(row.weightSky444t),
            DOGE: Number(row.weightDoge),
            TRUMP: Number(row.weightTrump),
          },
        };
      }
    } catch {
      // memory fallback
    }
  }
  return memory.settings;
}

async function userHasPgp(user: VoteUser): Promise<boolean> {
  if (user.loginMethod === "pgp" || user.openId?.startsWith("pgp:")) return true;
  const db = await getDb();
  if (!db) return false;
  try {
    const [row] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, user.id)).limit(1);
    return Boolean(row && !row.revokedAt);
  } catch {
    return false;
  }
}

async function hydrateUser(user: VoteUser | null): Promise<VoteUser | null> {
  if (!user) return null;
  const db = await getDb();
  if (!db) return user;
  try {
    const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!row) return user;
    return {
      id: row.id,
      loginMethod: row.loginMethod,
      emailVerifiedAt: row.emailVerifiedAt,
      createdAt: row.createdAt,
      reputation: row.reputation,
      xp: row.xp,
      role: row.role,
      openId: row.openId,
    };
  } catch {
    return user;
  }
}

async function tokenBalancesFor(userId: number): Promise<VoteTokenBalances> {
  const wallets = await listLinkedWallets(userId);
  const snapshot = await balanceReader({
    evm: wallets.find((wallet) => wallet.chain === "evm")?.address ?? null,
    doge: wallets.find((wallet) => wallet.chain === "doge")?.address ?? null,
    solana: wallets.find((wallet) => wallet.chain === "solana")?.address ?? null,
  });
  await rememberBalanceCache(userId, snapshot);
  return { SKY444T: snapshot.SKY444T, DOGE: snapshot.DOGE, TRUMP: snapshot.TRUMP };
}

export async function getVotingPower(user: VoteUser | null, pollId?: number): Promise<VotingPowerBreakdown> {
  const settings = await loadSettings();
  const hydrated = await hydrateUser(user);
  if (!hydrated) {
    return {
      ...uncappedVotingPower({
        eligible: false,
        balances: { SKY444T: 0, DOGE: 0, TRUMP: 0 },
        table: settings.table,
        reputation: 0,
        xp: 0,
      }),
      reason: "Sign in to vote.",
      capped: 0,
      capShare: settings.capShare,
      snapshotLocked: false,
    };
  }

  if (pollId) {
    const existing = await findBallot(pollId, hydrated.id);
    if (existing) {
      return { ...existing.snapshot, snapshotLocked: true, capShare: settings.capShare };
    }
  }

  const pgpVerified = await userHasPgp(hydrated);
  const reason = eligibilityReason({
    signedIn: true,
    emailVerified: Boolean(hydrated.emailVerifiedAt),
    pgpVerified,
    createdAt: hydrated.createdAt,
  });
  const balances = reason ? { SKY444T: 0, DOGE: 0, TRUMP: 0 } : await tokenBalancesFor(hydrated.id);
  const uncapped = uncappedVotingPower({
    eligible: !reason,
    balances,
    table: settings.table,
    reputation: hydrated.reputation ?? 0,
    xp: hydrated.xp ?? 0,
  });
  return {
    ...uncapped,
    reason,
    capped: uncapped.uncapped,
    capShare: settings.capShare,
    snapshotLocked: false,
  };
}

async function loadPolls(): Promise<PollRow[]> {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(communityVotePolls).orderBy(desc(communityVotePolls.createdAt));
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        category: row.category as CommunityVoteCategory,
        status: row.status as PollRow["status"],
        startsAt: asDate(row.startsAt),
        endsAt: asDate(row.endsAt),
        createdBy: row.createdBy,
        proposalId: row.proposalId,
        closedAt: row.closedAt,
        createdAt: asDate(row.createdAt),
      }));
    } catch {
      // memory
    }
  }
  return memory.polls;
}

async function loadOptions(pollId: number): Promise<OptionRow[]> {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(communityVoteOptions).where(eq(communityVoteOptions.pollId, pollId));
      return rows.map((row) => ({ id: row.id, pollId: row.pollId, label: row.label, sortOrder: row.sortOrder }));
    } catch {
      // memory
    }
  }
  return memory.options.filter((row) => row.pollId === pollId).sort((a, b) => a.sortOrder - b.sortOrder);
}

async function loadBallots(pollId: number): Promise<BallotRow[]> {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(communityVoteBallots).where(eq(communityVoteBallots.pollId, pollId));
      return rows.map((row) => ({
        id: row.id,
        pollId: row.pollId,
        userId: row.userId,
        optionId: row.optionId,
        snapshot: row.snapshotJson as VotingPowerBreakdown,
        uncappedWeight: Number(row.uncappedWeight),
        createdAt: asDate(row.createdAt),
        updatedAt: asDate(row.updatedAt),
      }));
    } catch {
      // memory
    }
  }
  return memory.ballots.filter((row) => row.pollId === pollId);
}

async function findBallot(pollId: number, userId: number): Promise<BallotRow | null> {
  return (await loadBallots(pollId)).find((row) => row.userId === userId) ?? null;
}

async function publishPulseCard(poll: PollRow) {
  const card: PulseCard = {
    id: memory.nextCard++,
    pollId: poll.id,
    title: `New community poll: ${poll.title}`,
    body: `SkyPulse · ${poll.category} · non-binding community voting. Open /vote to read the options.`,
    href: `/vote?poll=${poll.id}`,
    createdAt: new Date(),
  };
  const db = await getDb();
  if (db) {
    try {
      await db.insert(communityVotePulseCards).values({
        pollId: card.pollId,
        title: card.title,
        body: card.body,
        href: card.href,
      });
    } catch {
      // memory
    }
  }
  if (!memory.cards.some((item) => item.pollId === poll.id)) memory.cards.unshift(card);
}

export async function listPulseCards() {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(communityVotePulseCards).orderBy(desc(communityVotePulseCards.createdAt)).limit(8);
      if (rows.length) {
        return rows.map((row) => ({
          id: row.id,
          pollId: row.pollId,
          title: row.title,
          body: row.body,
          href: row.href,
          createdAt: asDate(row.createdAt),
        }));
      }
    } catch {
      // memory
    }
  }
  return memory.cards.slice(0, 8);
}

async function tallyPoll(poll: PollRow, viewerId?: number | null) {
  const settings = await loadSettings();
  const options = await loadOptions(poll.id);
  const ballots = await loadBallots(poll.id);
  const capped = applyVoterCap(ballots.map((ballot) => ballot.uncappedWeight), settings.capShare);
  const weighted = options.map((option) => ({
    optionId: option.id,
    label: option.label,
    rawVotes: ballots.filter((ballot) => ballot.optionId === option.id).length,
    weightedVotes: ballots.reduce((sum, ballot, index) => (
      ballot.optionId === option.id ? sum + (capped[index] ?? 0) : sum
    ), 0),
  }));
  const rawTotal = ballots.length;
  const weightedTotal = weighted.reduce((sum, row) => sum + row.weightedVotes, 0);
  const mine = viewerId ? ballots.find((ballot) => ballot.userId === viewerId) ?? null : null;
  return {
    ...poll,
    status: pollStatus(poll),
    options: weighted.map((row) => ({
      ...row,
      rawPercent: rawTotal ? (row.rawVotes / rawTotal) * 100 : 0,
      weightedPercent: weightedTotal ? (row.weightedVotes / weightedTotal) * 100 : 0,
    })),
    rawTotal,
    weightedTotal,
    myOptionId: mine?.optionId ?? null,
    disclaimer: COMMUNITY_VOTE_DISCLAIMER,
  };
}

export async function listPolls(input: { category?: string; archive?: boolean; viewerId?: number | null }) {
  const polls = await loadPolls();
  const now = new Date();
  const filtered = polls
    .map((poll) => ({ ...poll, status: pollStatus(poll, now) }))
    .filter((poll) => (input.archive ? poll.status === "closed" : poll.status !== "closed"))
    .filter((poll) => !input.category || poll.category === input.category);
  return Promise.all(filtered.map((poll) => tallyPoll(poll, input.viewerId)));
}

export async function getPoll(pollId: number, viewerId?: number | null) {
  const poll = (await loadPolls()).find((row) => row.id === pollId);
  if (!poll) return null;
  return tallyPoll(poll, viewerId);
}

export async function createPoll(input: {
  actor: VoteUser;
  title: string;
  description: string;
  category: string;
  options: string[];
  startsAt: Date | string;
  endsAt: Date | string;
  proposalId?: number | null;
}) {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 4) throw new Error("Give the poll a short title.");
  const options = cleanOptions(input.options);
  const category = cleanCategory(input.category);
  const startsAt = asDate(input.startsAt);
  const endsAt = asDate(input.endsAt);
  if (!(endsAt.getTime() > startsAt.getTime())) throw new Error("End time must be after start time.");
  const status = pollStatus({ status: "open", startsAt, endsAt, closedAt: null });

  const db = await getDb();
  let poll: PollRow;
  if (db) {
    try {
      const inserted = await db.insert(communityVotePolls).values({
        title,
        description,
        category,
        status,
        startsAt,
        endsAt,
        createdBy: input.actor.id,
        proposalId: input.proposalId ?? null,
      });
      const id = insertId(inserted) || memory.nextPoll;
      for (const [index, label] of options.entries()) {
        await db.insert(communityVoteOptions).values({ pollId: id, label, sortOrder: index });
      }
      poll = {
        id,
        title,
        description,
        category,
        status,
        startsAt,
        endsAt,
        createdBy: input.actor.id,
        proposalId: input.proposalId ?? null,
        closedAt: null,
        createdAt: new Date(),
      };
      await publishPulseCard(poll);
      return tallyPoll(poll);
    } catch {
      // memory fallback
    }
  }

  poll = {
    id: memory.nextPoll++,
    title,
    description,
    category,
    status,
    startsAt,
    endsAt,
    createdBy: input.actor.id,
    proposalId: input.proposalId ?? null,
    closedAt: null,
    createdAt: new Date(),
  };
  memory.polls.unshift(poll);
  options.forEach((label, index) => {
    memory.options.push({ id: memory.nextOption++, pollId: poll.id, label, sortOrder: index });
  });
  await publishPulseCard(poll);
  return tallyPoll(poll);
}

export async function closePoll(pollId: number) {
  const db = await getDb();
  if (db) {
    try {
      await db.update(communityVotePolls).set({ status: "closed", closedAt: new Date() }).where(eq(communityVotePolls.id, pollId));
    } catch {
      // memory
    }
  }
  const poll = memory.polls.find((row) => row.id === pollId);
  if (poll) {
    poll.status = "closed";
    poll.closedAt = new Date();
  }
  return getPoll(pollId);
}

export async function castVote(input: { user: VoteUser; pollId: number; optionId: number }) {
  const limit = rateLimiter.check(`vote:${input.user.id}`, "api:community.vote");
  if (!limit.allowed) throw new Error("Too many vote attempts. Wait a moment and try again.");

  const poll = (await loadPolls()).find((row) => row.id === input.pollId);
  if (!poll) throw new Error("Poll not found.");
  if (pollStatus(poll) !== "open") throw new Error("This poll is not open.");
  const options = await loadOptions(poll.id);
  if (!options.some((option) => option.id === input.optionId)) throw new Error("Choose one of the listed options.");

  const existing = await findBallot(poll.id, input.user.id);
  const power = existing ? existing.snapshot : await getVotingPower(input.user, poll.id);
  if (!existing && power.reason) throw new Error(power.reason);

  const snapshot = { ...power, snapshotLocked: true };
  const db = await getDb();
  if (db) {
    try {
      if (existing) {
        await db.update(communityVoteBallots).set({ optionId: input.optionId }).where(and(
          eq(communityVoteBallots.pollId, poll.id),
          eq(communityVoteBallots.userId, input.user.id),
        ));
      } else {
        await db.insert(communityVoteBallots).values({
          pollId: poll.id,
          userId: input.user.id,
          optionId: input.optionId,
          snapshotJson: snapshot,
          uncappedWeight: snapshot.uncapped.toFixed(8),
        });
      }
      return getPoll(poll.id, input.user.id);
    } catch {
      // memory
    }
  }

  if (existing) {
    existing.optionId = input.optionId;
    existing.updatedAt = new Date();
  } else {
    memory.ballots.push({
      id: memory.nextBallot++,
      pollId: poll.id,
      userId: input.user.id,
      optionId: input.optionId,
      snapshot,
      uncappedWeight: snapshot.uncapped,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  return getPoll(poll.id, input.user.id);
}

export async function proposePoll(input: {
  user: VoteUser;
  title: string;
  description: string;
  category: string;
  options: string[];
  startsAt: Date | string;
  endsAt: Date | string;
}) {
  const settings = await loadSettings();
  const hydrated = await hydrateUser(input.user);
  const score = (hydrated?.reputation ?? 0) + (hydrated?.xp ?? 0);
  if (score < settings.proposalReputation) {
    throw new Error(`Proposals need reputation + XP of at least ${settings.proposalReputation}.`);
  }
  const limit = rateLimiter.check(`propose:${input.user.id}`, "api:community.propose");
  if (!limit.allowed) throw new Error("Too many proposals. Try again later.");
  const options = cleanOptions(input.options);
  const category = cleanCategory(input.category);
  const startsAt = asDate(input.startsAt);
  const endsAt = asDate(input.endsAt);
  if (!(endsAt.getTime() > startsAt.getTime())) throw new Error("End time must be after start time.");

  const row: ProposalRow = {
    id: memory.nextProposal++,
    userId: input.user.id,
    title: input.title.trim(),
    description: input.description.trim(),
    category,
    options,
    startsAt,
    endsAt,
    status: "pending",
    reviewedBy: null,
    reviewNote: null,
    createdAt: new Date(),
  };

  const db = await getDb();
  if (db) {
    try {
      const inserted = await db.insert(communityVoteProposals).values({
        userId: row.userId,
        title: row.title,
        description: row.description,
        category: row.category,
        optionsJson: options,
        startsAt,
        endsAt,
        status: "pending",
      });
      row.id = insertId(inserted) || row.id;
      return row;
    } catch {
      // memory
    }
  }
  memory.proposals.unshift(row);
  return row;
}

export async function listProposals(status: "pending" | "approved" | "rejected" | "all" = "pending") {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(communityVoteProposals).orderBy(desc(communityVoteProposals.createdAt));
      return rows
        .map((row) => ({
          id: row.id,
          userId: row.userId,
          title: row.title,
          description: row.description,
          category: row.category as CommunityVoteCategory,
          options: row.optionsJson as string[],
          startsAt: asDate(row.startsAt),
          endsAt: asDate(row.endsAt),
          status: row.status as ProposalRow["status"],
          reviewedBy: row.reviewedBy,
          reviewNote: row.reviewNote,
          createdAt: asDate(row.createdAt),
        }))
        .filter((row) => status === "all" || row.status === status);
    } catch {
      // memory
    }
  }
  return memory.proposals.filter((row) => status === "all" || row.status === status);
}

export async function reviewProposal(input: {
  actor: VoteUser;
  proposalId: number;
  approve: boolean;
  note?: string;
}) {
  const proposals = await listProposals("all");
  const proposal = proposals.find((row) => row.id === input.proposalId);
  if (!proposal || proposal.status !== "pending") throw new Error("Proposal is not pending.");
  const status = input.approve ? "approved" : "rejected";
  const db = await getDb();
  if (db) {
    try {
      await db.update(communityVoteProposals).set({
        status,
        reviewedBy: input.actor.id,
        reviewNote: input.note ?? null,
      }).where(eq(communityVoteProposals.id, proposal.id));
    } catch {
      // memory
    }
  }
  const memoryRow = memory.proposals.find((row) => row.id === proposal.id);
  if (memoryRow) {
    memoryRow.status = status;
    memoryRow.reviewedBy = input.actor.id;
    memoryRow.reviewNote = input.note ?? null;
  }
  if (!input.approve) return { proposal: { ...proposal, status }, poll: null };
  const poll = await createPoll({
    actor: input.actor,
    title: proposal.title,
    description: proposal.description,
    category: proposal.category,
    options: proposal.options,
    startsAt: proposal.startsAt,
    endsAt: proposal.endsAt,
    proposalId: proposal.id,
  });
  return { proposal: { ...proposal, status }, poll };
}

export async function updateVoteSettings(input: {
  capShare?: number;
  proposalReputation?: number;
  table?: Partial<TokenWeightTable>;
}) {
  const current = await loadSettings();
  const next: SettingsRow = {
    capShare: input.capShare ?? current.capShare,
    proposalReputation: input.proposalReputation ?? current.proposalReputation,
    table: {
      SKY444T: input.table?.SKY444T ?? current.table.SKY444T,
      DOGE: input.table?.DOGE ?? current.table.DOGE,
      TRUMP: input.table?.TRUMP ?? current.table.TRUMP,
    },
  };
  if (next.capShare < 0.01 || next.capShare > 1) throw new Error("Cap share must be between 1% and 100%.");
  memory.settings = next;
  const db = await getDb();
  if (db) {
    try {
      await db.insert(communityVoteSettings).values({
        id: 1,
        capShareBps: Math.round(next.capShare * 10_000),
        proposalReputation: next.proposalReputation,
        weightSky444t: String(next.table.SKY444T),
        weightDoge: String(next.table.DOGE),
        weightTrump: String(next.table.TRUMP),
      }).onDuplicateKeyUpdate({
        set: {
          capShareBps: Math.round(next.capShare * 10_000),
          proposalReputation: next.proposalReputation,
          weightSky444t: String(next.table.SKY444T),
          weightDoge: String(next.table.DOGE),
          weightTrump: String(next.table.TRUMP),
        },
      });
    } catch {
      // memory
    }
  }
  return next;
}

export async function getVoteHub(user: VoteUser | null) {
  const settings = await loadSettings();
  return {
    disclaimer: COMMUNITY_VOTE_DISCLAIMER,
    settings,
    power: await getVotingPower(user),
    open: await listPolls({ viewerId: user?.id ?? null }),
    archive: await listPolls({ archive: true, viewerId: user?.id ?? null }),
    cards: await listPulseCards(),
    wallets: user ? await listLinkedWallets(user.id) : [],
  };
}

export async function listOpenPollTitles(): Promise<string[]> {
  const open = await listPolls({});
  return open.filter((poll) => poll.status === "open").map((poll) => poll.title);
}

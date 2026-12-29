import { nanoid } from "nanoid";
import { utcDayStamp } from "@shared/gaming-fairness";
import { digestToRoll } from "@shared/sprint81-fair";
import {
  GUEST_PLAY_DISCLAIMER,
  GUEST_PLAY_MAX_WAGER,
  clampGuestWager,
  guestPayout,
} from "@shared/guest-play";
import {
  CASINO_CHARITY_NOTE,
  CASINO_TOURNAMENT_BUY_IN,
  badgeForPlace,
  tournamentDayStamp,
  tournamentEndsAt,
  type CasinoTablesState,
  type CasinoTournamentEntry,
} from "@shared/guest-casino";
import {
  collectVideoPoker,
  dealVideoPoker,
  drawVideoPoker,
  emptyVideoPokerTable,
  publicVideoPokerView,
  settleDoubleOrNothing,
  shufflePokerDeck,
  buildPokerDeck,
  type VideoPokerTable,
} from "@shared/guest-video-poker";
import {
  rouletteHotCold,
  settleRouletteBets,
  spinEuropeanRoulette,
  totalRouletteWager,
  validateRouletteBet,
  type RouletteBet,
} from "@shared/guest-roulette";
import {
  SLOT_JACKPOT_CONTRIBUTION,
  modeledCharityShare,
  resolveCasinoSlots,
  slotsJackpotAward,
  type SlotReelCount,
} from "@shared/guest-slots";
import { arcadeDigest, createArcadeSeed, hashArcadeSeed } from "./sprint81-crypto";
import {
  bumpJackpot,
  getGuestPlayJackpot,
  guardPlay,
  listGuestPlayLeaderboard,
  listGuestPlayRoundRows,
  listGuestPlaySessionRows,
  listGuestPlayTicker,
  nextDigest,
  parseJson,
  persistSession,
  publicSession,
  readCasinoTables,
  writeCasinoTables,
  recordRound,
  requireSession,
  shoeEntropy,
  unlockAchievements,
  type SessionRow,
} from "./guest-play-store";

function tablesOf(row: SessionRow): CasinoTablesState {
  return readCasinoTables(row, {});
}

function writeTables(row: SessionRow, tables: CasinoTablesState) {
  writeCasinoTables(row, tables as Record<string, unknown>);
}

function pokerOf(tables: CasinoTablesState): VideoPokerTable {
  return (tables.videoPoker as VideoPokerTable | undefined) ?? emptyVideoPokerTable();
}

function applyTournamentScore(row: SessionRow, wager: number, payout: number) {
  const tables = tablesOf(row);
  const today = tournamentDayStamp();
  if (!tables.tournament || tables.tournament.day !== today) return;
  tables.tournament.score += payout - wager;
  writeTables(row, tables);
}

async function finishCasinoRound(row: SessionRow, input: {
  game: string;
  wager: number;
  payout: number;
  won: boolean;
  outcome: string;
  nearMiss: string | null;
  seeds: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number };
}) {
  row.plays += 1;
  if (input.won) {
    row.wins += 1;
    row.streak += 1;
    row.bestStreak = Math.max(row.bestStreak, row.streak);
  } else {
    row.streak = 0;
  }
  unlockAchievements(row, input.game, input.outcome);
  applyTournamentScore(row, input.wager, input.payout);
  await persistSession(row);
  await bumpJackpot(SLOT_JACKPOT_CONTRIBUTION);
  await recordRound(row, {
    id: nanoid(16),
    nonce: row.nonce,
    handle: row.handle,
    game: input.game,
    wager: input.wager,
    payout: input.payout,
    won: input.won,
    outcome: input.outcome.slice(0, 160),
    nearMiss: input.nearMiss,
    serverSeedHash: input.seeds.serverSeedHash,
    serverSeed: input.seeds.serverSeed,
    clientSeed: input.seeds.clientSeed,
    seedNonce: input.seeds.nonce,
    createdAt: new Date(),
  });
  row.serverSeed = createArcadeSeed();
  row.serverSeedHash = hashArcadeSeed(row.serverSeed);
  await persistSession(row);
}

export async function dealGuestVideoPoker(input: { token: string; wager: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const live = pokerOf(tables);
  if (live.phase === "hold" || live.phase === "double") {
    return { success: false as const, message: "Finish the current video poker hand first.", table: publicVideoPokerView(live) };
  }
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(row, input.clientSeed);
  const deck = shufflePokerDeck(buildPokerDeck(), shoeEntropy(row) + arcadeDigest(row.serverSeed, `${row.clientSeed}:poker`, row.seedNonce));
  const table = dealVideoPoker(deck, wager);
  row.chips -= wager;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  tables.videoPoker = table;
  tables.videoPokerSeeds = seeds;
  writeTables(row, tables);
  await persistSession(row);
  return {
    success: true as const,
    table: publicVideoPokerView(table),
    chips: row.chips,
    serverSeedHash: seeds.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function drawGuestVideoPoker(input: { token: string; held: boolean[] }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  let table = pokerOf(tables);
  if (table.phase !== "hold") return { success: false as const, message: "Deal a video poker hand first.", table: publicVideoPokerView(table) };
  try {
    table = drawVideoPoker(table, input.held);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "That hold/draw is not available." };
  }
  tables.videoPoker = table;
  writeTables(row, tables);
  await persistSession(row);
  if (table.phase === "settled") {
    return settleVideoPoker(row, table, tables.videoPokerSeeds);
  }
  return {
    success: true as const,
    table: publicVideoPokerView(table),
    chips: row.chips,
    offerDouble: true,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

async function settleVideoPoker(row: SessionRow, table: VideoPokerTable, seeds: CasinoTablesState["videoPokerSeeds"]) {
  const payout = table.payout;
  row.chips += payout;
  const won = payout > 0;
  const outcome = `video-poker:${table.rank}:${table.cards.map((card) => card.id).join("-")}`;
  const usedSeeds = seeds ?? {
    serverSeed: row.serverSeed,
    serverSeedHash: row.serverSeedHash,
    clientSeed: row.clientSeed,
    nonce: row.seedNonce,
  };
  const tables = tablesOf(row);
  tables.videoPoker = table;
  tables.videoPokerSeeds = null;
  writeTables(row, tables);
  await finishCasinoRound(row, {
    game: "video-poker",
    wager: table.wager,
    payout,
    won,
    outcome,
    nearMiss: won ? null : "Near miss — one card off a paying hand.",
    seeds: usedSeeds,
  });
  return {
    success: true as const,
    table: publicVideoPokerView(table),
    payout,
    won,
    chips: row.chips,
    streak: row.streak,
    promptSignIn: won || row.streak >= 3,
    serverSeed: usedSeeds.serverSeed,
    serverSeedHash: usedSeeds.serverSeedHash,
    nextServerSeedHash: row.serverSeedHash,
    clientSeed: usedSeeds.clientSeed,
    nonce: usedSeeds.nonce,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function collectGuestVideoPoker(input: { token: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  let table = pokerOf(tables);
  if (table.phase !== "double") return { success: false as const, message: "No video poker win to collect.", table: publicVideoPokerView(table) };
  table = collectVideoPoker(table);
  return settleVideoPoker(row, table, tables.videoPokerSeeds);
}

export async function doubleGuestVideoPoker(input: { token: string; guess: "red" | "black" }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  let table = pokerOf(tables);
  if (table.phase !== "double") return { success: false as const, message: "Double-or-nothing needs a winning hand.", table: publicVideoPokerView(table) };
  try {
    table = settleDoubleOrNothing(table, input.guess);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Double-or-nothing could not settle." };
  }
  return settleVideoPoker(row, table, tables.videoPokerSeeds);
}

export async function spinGuestRoulette(input: { token: string; bets: RouletteBet[]; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  if (!input.bets.length) return { success: false as const, message: "Place at least one roulette chip." };
  for (const bet of input.bets) {
    const invalid = validateRouletteBet(bet);
    if (invalid) return { success: false as const, message: invalid };
  }
  const wager = totalRouletteWager(input.bets);
  if (wager < 1 || wager > GUEST_PLAY_MAX_WAGER) {
    return { success: false as const, message: "Total roulette chips must be between 1 and 50." };
  }
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(row, input.clientSeed);
  const spin = spinEuropeanRoulette(digestToRoll(seeds.digest));
  const settled = settleRouletteBets(input.bets, spin.number);
  row.chips = row.chips - wager + settled.payout;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  const tables = tablesOf(row);
  const history = [...(tables.rouletteHistory ?? []), { number: spin.number, color: spin.color, createdAt: new Date().toISOString() }].slice(-20);
  tables.rouletteHistory = history;
  writeTables(row, tables);
  const straightHit = settled.settled.some((bet) => bet.won && bet.type === "straight");
  await finishCasinoRound(row, {
    game: "roulette",
    wager,
    payout: settled.payout,
    won: settled.won,
    outcome: `roulette:${spin.number}:${spin.color}${straightHit ? ":straight" : ""}`,
    nearMiss: !settled.won && [1, 2, 3, 34, 35, 36].includes(spin.number) ? "Near miss — the ball settled on the rim of your call." : null,
    seeds,
  });
  return {
    success: true as const,
    ...spin,
    bets: settled.settled,
    wager,
    payout: settled.payout,
    won: settled.won,
    chips: row.chips,
    history,
    hotCold: rouletteHotCold(history.map((item) => item.number)),
    promptSignIn: settled.won || row.streak >= 3,
    serverSeed: seeds.serverSeed,
    serverSeedHash: seeds.serverSeedHash,
    nextServerSeedHash: row.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function spinGuestSlots(input: { token: string; wager: number; reels?: number; skin?: string; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const reelCount: SlotReelCount = input.reels === 5 ? 5 : 3;
  const seeds = nextDigest(row, input.clientSeed);
  const entropy = `${seeds.digest}${arcadeDigest(row.serverSeed, `${seeds.clientSeed}:slots`, seeds.nonce)}`;
  const resolved = resolveCasinoSlots(entropy, reelCount, input.skin);
  const jackpot = await getGuestPlayJackpot();
  const jackpotWin = resolved.jackpotHit ? slotsJackpotAward(jackpot.meter) : 0;
  const payout = (resolved.won ? guestPayout(wager, resolved.payoutMultiplier) : 0) + jackpotWin;
  const charityShare = modeledCharityShare(wager);
  row.chips = row.chips - wager + payout;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  await finishCasinoRound(row, {
    game: reelCount === 5 ? "slots-5" : "slots",
    wager,
    payout,
    won: payout > 0,
    outcome: resolved.outcome,
    nearMiss: resolved.near && payout === 0 ? "Near miss — matching reels locked in." : null,
    seeds,
  });
  const meter = await getGuestPlayJackpot();
  return {
    success: true as const,
    ...resolved,
    wager,
    payout,
    jackpotWin,
    jackpot: meter.meter,
    charityShare,
    charityShareBps: resolved.charityShareBps,
    charityNote: CASINO_CHARITY_NOTE,
    chips: row.chips,
    promptSignIn: payout > 0 || row.streak >= 3,
    serverSeed: seeds.serverSeed,
    serverSeedHash: seeds.serverSeedHash,
    nextServerSeedHash: row.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

async function settleTournamentBadges() {
  const today = tournamentDayStamp();
  const rows = await listGuestPlaySessionRows();
  const ranked = rows
    .map((row) => ({ row, tournament: tablesOf(row).tournament }))
    .filter((item) => item.tournament && item.tournament.day < today)
    .sort((a, b) => (b.tournament?.score ?? 0) - (a.tournament?.score ?? 0));
  const byDay = new Map<string, typeof ranked>();
  for (const item of ranked) {
    const day = item.tournament!.day;
    const list = byDay.get(day) ?? [];
    list.push(item);
    byDay.set(day, list);
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => (b.tournament?.score ?? 0) - (a.tournament?.score ?? 0));
    for (let i = 0; i < Math.min(3, list.length); i += 1) {
      const item = list[i]!;
      const badge = badgeForPlace(i + 1);
      if (!badge || item.tournament?.awardedBadge) continue;
      const tables = tablesOf(item.row);
      if (tables.tournament) tables.tournament.awardedBadge = badge;
      writeTables(item.row, tables);
      const earned = new Set(parseJson<string[]>(item.row.achievementsJson, []));
      earned.add(badge);
      item.row.achievementsJson = JSON.stringify([...earned]);
      await persistSession(item.row);
    }
  }
}

export async function joinGuestTournament(input: { token: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  await settleTournamentBadges();
  const today = tournamentDayStamp();
  const tables = tablesOf(row);
  if (tables.tournament?.day === today) {
    return { success: true as const, alreadyJoined: true as const, tournament: tables.tournament, chips: row.chips, disclaimer: GUEST_PLAY_DISCLAIMER };
  }
  const blocked = guardPlay(row, CASINO_TOURNAMENT_BUY_IN);
  if (blocked) return blocked;
  row.chips -= CASINO_TOURNAMENT_BUY_IN;
  row.dailyWagered += CASINO_TOURNAMENT_BUY_IN;
  row.wagerDay = utcDayStamp();
  const tournament: CasinoTournamentEntry = {
    day: today,
    buyIn: CASINO_TOURNAMENT_BUY_IN,
    score: 0,
    joinedAt: new Date().toISOString(),
    awardedBadge: tables.tournament?.awardedBadge ?? null,
  };
  tables.tournament = tournament;
  writeTables(row, tables);
  await persistSession(row);
  return {
    success: true as const,
    alreadyJoined: false as const,
    tournament,
    chips: row.chips,
    buyIn: CASINO_TOURNAMENT_BUY_IN,
    endsAt: tournamentEndsAt(today),
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function getGuestTournament(token?: string) {
  await settleTournamentBadges();
  const today = tournamentDayStamp();
  const rows = await listGuestPlaySessionRows();
  const board = rows
    .map((row) => ({ handle: row.handle, tournament: tablesOf(row).tournament, badges: parseJson<string[]>(row.achievementsJson, []) }))
    .filter((item) => item.tournament?.day === today)
    .sort((a, b) => (b.tournament?.score ?? 0) - (a.tournament?.score ?? 0))
    .slice(0, 12)
    .map((item, index) => ({
      rank: index + 1,
      handle: item.handle,
      score: item.tournament?.score ?? 0,
      badge: badgeForPlace(index + 1),
    }));
  let mine: CasinoTournamentEntry | null = null;
  if (token) {
    const state = await requireSession(token);
    if (state.success) mine = tablesOf(state.row).tournament ?? null;
  }
  return {
    day: today,
    buyIn: CASINO_TOURNAMENT_BUY_IN,
    endsAt: tournamentEndsAt(today),
    board,
    mine,
    cashValue: 0,
    disclaimer: GUEST_PLAY_DISCLAIMER,
  };
}

export async function getCasinoLobby() {
  const [ticker, leaderboard, jackpot, tournament] = await Promise.all([
    listGuestPlayTicker(),
    listGuestPlayLeaderboard(),
    getGuestPlayJackpot(),
    getGuestTournament(),
  ]);
  const counts = new Map<string, number>();
  for (const round of listGuestPlayRoundRows()) {
    counts.set(round.game, (counts.get(round.game) ?? 0) + 1);
  }
  const hotGames = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([game, plays]) => ({ game, plays }));
  return {
    ticker,
    leaderboard,
    jackpot: { ...jackpot, charityNote: CASINO_CHARITY_NOTE, modeledCharityShareBps: 1000 },
    hotGames,
    tournament,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
  };
}

export async function getGuestCasinoState(token: string) {
  const state = await requireSession(token);
  if (!state.success) return state;
  const tables = tablesOf(state.row);
  return {
    success: true as const,
    ...publicSession(state.row, token),
    videoPoker: publicVideoPokerView(pokerOf(tables)),
    rouletteHistory: tables.rouletteHistory ?? [],
    rouletteHotCold: rouletteHotCold((tables.rouletteHistory ?? []).map((item) => item.number)),
    tournament: tables.tournament ?? null,
  };
}

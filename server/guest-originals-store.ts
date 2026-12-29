import { nanoid } from "nanoid";
import { utcDayStamp } from "@shared/gaming-fairness";
import { GUEST_PLAY_DISCLAIMER, clampGuestWager, guestPayout } from "@shared/guest-play";
import type { CasinoTablesState } from "@shared/guest-casino";
import {
  hiloDeck,
  hiloGuessWins,
  hiloStepMultiplier,
  isTowerDifficulty,
  isWheelRisk,
  minesMultiplier,
  placeMines,
  placeTowerTraps,
  resolveDiamonds,
  resolveKeno,
  resolveLimbo,
  resolveWheel,
  towerMultiplier,
  type HiLoCard,
  type TowerDifficulty,
} from "@shared/guest-originals";
import { arcadeDigest, createArcadeSeed, hashArcadeSeed } from "./sprint81-crypto";
import {
  bumpJackpot,
  guardPlay,
  nextDigest,
  persistSession,
  readCasinoTables,
  recordRound,
  requireSession,
  shoeEntropy,
  unlockAchievements,
  writeCasinoTables,
  type SessionRow,
} from "./guest-play-store";

type MinesState = {
  phase: "idle" | "play" | "settled";
  mines: number[];
  revealed: number[];
  mineCount: number;
  wager: number;
  seeds: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number } | null;
};

type HiLoState = {
  phase: "idle" | "play" | "settled";
  deck: HiLoCard[];
  cursor: number;
  current: HiLoCard | null;
  wager: number;
  multiplier: number;
  seeds: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number } | null;
};

type TowersState = {
  phase: "idle" | "play" | "settled";
  traps: number[][];
  picks: number[];
  difficulty: TowerDifficulty;
  wager: number;
  seeds: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number } | null;
};

function tablesOf(row: SessionRow): CasinoTablesState {
  return readCasinoTables(row, {});
}

function writeTables(row: SessionRow, tables: CasinoTablesState) {
  writeCasinoTables(row, tables as Record<string, unknown>);
}

async function finishOriginal(row: SessionRow, input: {
  game: string;
  wager: number;
  payout: number;
  won: boolean;
  outcome: string;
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
  await persistSession(row);
  await bumpJackpot(1);
  await recordRound(row, {
    id: nanoid(16),
    nonce: row.nonce,
    handle: row.handle,
    game: input.game,
    wager: input.wager,
    payout: input.payout,
    won: input.won,
    outcome: input.outcome.slice(0, 160),
    nearMiss: null,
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

function publicMines(state: MinesState | undefined) {
  const live = state ?? { phase: "idle" as const, mines: [], revealed: [], mineCount: 3, wager: 0, seeds: null };
  return {
    phase: live.phase,
    revealed: live.revealed,
    mineCount: live.mineCount,
    wager: live.wager,
    multiplier: minesMultiplier(live.mineCount, live.revealed.length),
    mines: live.phase === "settled" ? live.mines : [],
    canCashout: live.phase === "play" && live.revealed.length > 0,
  };
}

export async function startGuestMines(input: { token: string; wager: number; mineCount: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const live = tables.mines as MinesState | undefined;
  if (live?.phase === "play") return { success: false as const, message: "Finish the current mines round first.", table: publicMines(live) };
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const mineCount = Math.max(1, Math.min(24, Math.floor(input.mineCount || 3)));
  const seeds = nextDigest(row, input.clientSeed);
  const mines: MinesState = {
    phase: "play",
    mines: placeMines(shoeEntropy(row) + seeds.digest, mineCount),
    revealed: [],
    mineCount,
    wager,
    seeds,
  };
  row.chips -= wager;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  tables.mines = mines;
  writeTables(row, tables);
  await persistSession(row);
  return { success: true as const, table: publicMines(mines), chips: row.chips, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function revealGuestMine(input: { token: string; tile: number }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const mines = tables.mines as MinesState | undefined;
  if (!mines || mines.phase !== "play") return { success: false as const, message: "Start a mines round first." };
  if (!Number.isInteger(input.tile) || input.tile < 0 || input.tile > 24) return { success: false as const, message: "Pick a tile from 0 to 24." };
  if (mines.revealed.includes(input.tile)) return { success: false as const, message: "That tile is already open." };
  mines.revealed.push(input.tile);
  const hit = mines.mines.includes(input.tile);
  if (hit) {
    mines.phase = "settled";
    tables.mines = mines;
    writeTables(row, tables);
    const seeds = mines.seeds!;
    await finishOriginal(row, { game: "mines", wager: mines.wager, payout: 0, won: false, outcome: `mines:bust:${mines.revealed.join("-")}`, seeds });
    return { success: true as const, table: publicMines(mines), payout: 0, won: false, chips: row.chips, serverSeed: seeds.serverSeed, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
  }
  tables.mines = mines;
  writeTables(row, tables);
  await persistSession(row);
  if (mines.revealed.length >= 25 - mines.mineCount) return cashoutGuestMines({ token: input.token });
  return { success: true as const, table: publicMines(mines), chips: row.chips, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function cashoutGuestMines(input: { token: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const mines = tables.mines as MinesState | undefined;
  if (!mines || mines.phase !== "play" || mines.revealed.length === 0) return { success: false as const, message: "Reveal a safe tile before cashing out." };
  const multiplier = minesMultiplier(mines.mineCount, mines.revealed.length);
  const payout = guestPayout(mines.wager, multiplier);
  mines.phase = "settled";
  tables.mines = mines;
  writeTables(row, tables);
  row.chips += payout;
  const seeds = mines.seeds!;
  await finishOriginal(row, { game: "mines", wager: mines.wager, payout, won: true, outcome: `mines:cash:${multiplier}:${mines.revealed.join("-")}`, seeds });
  return { success: true as const, table: publicMines(mines), payout, won: true, multiplier, chips: row.chips, serverSeed: seeds.serverSeed, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

async function settleInstant(row: SessionRow, game: string, wager: number, resolved: { outcome: string; won: boolean; payoutMultiplier: number }, seeds: ReturnType<typeof nextDigest>, extra: Record<string, unknown>) {
  const payout = resolved.won || resolved.payoutMultiplier > 0 ? guestPayout(wager, resolved.payoutMultiplier) : 0;
  row.chips = row.chips - wager + payout;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  await finishOriginal(row, { game, wager, payout, won: payout > wager || resolved.won, outcome: resolved.outcome, seeds });
  return {
    success: true as const,
    ...resolved,
    ...extra,
    wager,
    payout,
    chips: row.chips,
    serverSeed: seeds.serverSeed,
    serverSeedHash: seeds.serverSeedHash,
    nextServerSeedHash: row.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    cashValue: 0,
    sky444t: 0,
    disclaimer: GUEST_PLAY_DISCLAIMER,
  };
}

export async function playGuestLimbo(input: { token: string; wager: number; target: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(state.row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(state.row, input.clientSeed);
  return settleInstant(state.row, "limbo", wager, resolveLimbo(seeds.digest, input.target), seeds, {});
}

export async function playGuestKeno(input: { token: string; wager: number; picks: number[]; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  if (input.picks.length < 1 || input.picks.length > 10) return { success: false as const, message: "Pick 1 to 10 keno numbers." };
  const blocked = guardPlay(state.row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(state.row, input.clientSeed);
  const entropy = `${seeds.digest}${arcadeDigest(state.row.serverSeed, `${seeds.clientSeed}:keno`, seeds.nonce)}`;
  return settleInstant(state.row, "keno", wager, resolveKeno(entropy, input.picks), seeds, {});
}

export async function playGuestWheel(input: { token: string; wager: number; risk?: string; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(state.row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(state.row, input.clientSeed);
  const risk = isWheelRisk(input.risk ?? "") ? (input.risk as "low" | "medium" | "high") : "medium";
  return settleInstant(state.row, "wheel", wager, resolveWheel(seeds.digest, risk), seeds, {});
}

export async function playGuestDiamonds(input: { token: string; wager: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(state.row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(state.row, input.clientSeed);
  const entropy = `${seeds.digest}${arcadeDigest(state.row.serverSeed, `${seeds.clientSeed}:diamonds`, seeds.nonce)}`;
  return settleInstant(state.row, "diamonds", wager, resolveDiamonds(entropy), seeds, {});
}

function publicHiLo(state: HiLoState | undefined) {
  const live = state ?? { phase: "idle" as const, deck: [], cursor: 0, current: null, wager: 0, multiplier: 1, seeds: null };
  return {
    phase: live.phase,
    current: live.current,
    wager: live.wager,
    multiplier: live.multiplier,
    canGuess: live.phase === "play",
    canCashout: live.phase === "play" && live.multiplier > 1,
  };
}

export async function startGuestHiLo(input: { token: string; wager: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const live = tables.hilo as HiLoState | undefined;
  if (live?.phase === "play") return { success: false as const, message: "Finish the current Hi-Lo round first.", table: publicHiLo(live) };
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(row, input.clientSeed);
  const deck = hiloDeck(shoeEntropy(row) + seeds.digest);
  const hilo: HiLoState = { phase: "play", deck, cursor: 1, current: deck[0]!, wager, multiplier: 1, seeds };
  row.chips -= wager;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  tables.hilo = hilo;
  writeTables(row, tables);
  await persistSession(row);
  return { success: true as const, table: publicHiLo(hilo), chips: row.chips, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function guessGuestHiLo(input: { token: string; guess: "higher" | "lower" }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const hilo = tables.hilo as HiLoState | undefined;
  if (!hilo || hilo.phase !== "play" || !hilo.current) return { success: false as const, message: "Start a Hi-Lo round first." };
  const next = hilo.deck[hilo.cursor];
  if (!next) return cashoutGuestHiLo({ token: input.token });
  const step = hiloStepMultiplier(hilo.current, input.guess);
  const won = step > 0 && hiloGuessWins(hilo.current, next, input.guess);
  hilo.cursor += 1;
  hilo.current = next;
  if (!won) {
    hilo.phase = "settled";
    hilo.multiplier = 0;
    tables.hilo = hilo;
    writeTables(row, tables);
    const seeds = hilo.seeds!;
    await finishOriginal(row, { game: "hilo", wager: hilo.wager, payout: 0, won: false, outcome: `hilo:lose:${next.label}`, seeds });
    return { success: true as const, table: publicHiLo(hilo), next, payout: 0, won: false, chips: row.chips, serverSeed: seeds.serverSeed, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
  }
  hilo.multiplier = Math.floor(hilo.multiplier * step * 100) / 100;
  tables.hilo = hilo;
  writeTables(row, tables);
  await persistSession(row);
  return { success: true as const, table: publicHiLo(hilo), next, chips: row.chips, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function cashoutGuestHiLo(input: { token: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const hilo = tables.hilo as HiLoState | undefined;
  if (!hilo || hilo.phase !== "play" || hilo.multiplier <= 1) return { success: false as const, message: "Win a Hi-Lo guess before cashing out." };
  const payout = guestPayout(hilo.wager, hilo.multiplier);
  hilo.phase = "settled";
  tables.hilo = hilo;
  writeTables(row, tables);
  row.chips += payout;
  const seeds = hilo.seeds!;
  await finishOriginal(row, { game: "hilo", wager: hilo.wager, payout, won: true, outcome: `hilo:cash:${hilo.multiplier}`, seeds });
  return { success: true as const, table: publicHiLo(hilo), payout, won: true, chips: row.chips, serverSeed: seeds.serverSeed, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

function publicTowers(state: TowersState | undefined) {
  const live = state ?? { phase: "idle" as const, traps: [], picks: [], difficulty: "medium" as const, wager: 0, seeds: null };
  return {
    phase: live.phase,
    picks: live.picks,
    difficulty: live.difficulty,
    wager: live.wager,
    row: live.picks.length,
    multiplier: towerMultiplier(live.difficulty, live.picks.length),
    traps: live.phase === "settled" ? live.traps : [],
    canCashout: live.phase === "play" && live.picks.length > 0,
  };
}

export async function startGuestTowers(input: { token: string; wager: number; difficulty?: string; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const live = tables.towers as TowersState | undefined;
  if (live?.phase === "play") return { success: false as const, message: "Finish the current tower climb first.", table: publicTowers(live) };
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const difficulty: TowerDifficulty = isTowerDifficulty(input.difficulty ?? "") ? (input.difficulty as TowerDifficulty) : "medium";
  const seeds = nextDigest(row, input.clientSeed);
  const towers: TowersState = {
    phase: "play",
    traps: placeTowerTraps(shoeEntropy(row) + seeds.digest, difficulty),
    picks: [],
    difficulty,
    wager,
    seeds,
  };
  row.chips -= wager;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  tables.towers = towers;
  writeTables(row, tables);
  await persistSession(row);
  return { success: true as const, table: publicTowers(towers), chips: row.chips, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function climbGuestTowers(input: { token: string; tile: number }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const towers = tables.towers as TowersState | undefined;
  if (!towers || towers.phase !== "play") return { success: false as const, message: "Start a tower climb first." };
  const rowIndex = towers.picks.length;
  const traps = towers.traps[rowIndex] ?? [];
  towers.picks.push(input.tile);
  if (traps.includes(input.tile)) {
    towers.phase = "settled";
    tables.towers = towers;
    writeTables(row, tables);
    const seeds = towers.seeds!;
    await finishOriginal(row, { game: "towers", wager: towers.wager, payout: 0, won: false, outcome: `towers:bust:${rowIndex}`, seeds });
    return { success: true as const, table: publicTowers(towers), payout: 0, won: false, chips: row.chips, serverSeed: seeds.serverSeed, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
  }
  tables.towers = towers;
  writeTables(row, tables);
  await persistSession(row);
  if (towers.picks.length >= towers.traps.length) return cashoutGuestTowers({ token: input.token });
  return { success: true as const, table: publicTowers(towers), chips: row.chips, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function cashoutGuestTowers(input: { token: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  const tables = tablesOf(row);
  const towers = tables.towers as TowersState | undefined;
  if (!towers || towers.phase !== "play" || towers.picks.length === 0) return { success: false as const, message: "Clear a tower row before cashing out." };
  const multiplier = towerMultiplier(towers.difficulty, towers.picks.length);
  const payout = guestPayout(towers.wager, multiplier);
  towers.phase = "settled";
  tables.towers = towers;
  writeTables(row, tables);
  row.chips += payout;
  const seeds = towers.seeds!;
  await finishOriginal(row, { game: "towers", wager: towers.wager, payout, won: true, outcome: `towers:cash:${multiplier}`, seeds });
  return { success: true as const, table: publicTowers(towers), payout, won: true, multiplier, chips: row.chips, serverSeed: seeds.serverSeed, serverSeedHash: seeds.serverSeedHash, clientSeed: seeds.clientSeed, nonce: seeds.nonce, cashValue: 0, sky444t: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

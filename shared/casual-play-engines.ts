import { mulberry32 } from "./casual-play";

export type Dir = "up" | "down" | "left" | "right";

export type Board2048 = {
  cells: number[];
  score: number;
  rng: () => number;
  over: boolean;
};

function emptyCells(cells: number[]) {
  return cells.map((value, index) => (value === 0 ? index : -1)).filter((index) => index >= 0);
}

function spawn(board: Board2048) {
  const empties = emptyCells(board.cells);
  if (empties.length === 0) return;
  const index = empties[Math.floor(board.rng() * empties.length)]!;
  board.cells[index] = board.rng() < 0.9 ? 2 : 4;
}

export function create2048(seed: number): Board2048 {
  const board: Board2048 = { cells: Array.from({ length: 16 }, () => 0), score: 0, rng: mulberry32(seed), over: false };
  spawn(board);
  spawn(board);
  return board;
}

function slide(line: number[]): { line: number[]; gained: number; moved: boolean } {
  const compact = line.filter((value) => value !== 0);
  const next: number[] = [];
  let gained = 0;
  for (let i = 0; i < compact.length; i += 1) {
    if (compact[i] === compact[i + 1]) {
      const merged = compact[i]! * 2;
      next.push(merged);
      gained += merged;
      i += 1;
    } else {
      next.push(compact[i]!);
    }
  }
  while (next.length < 4) next.push(0);
  const moved = next.some((value, index) => value !== line[index]);
  return { line: next, gained, moved };
}

function linesFor(dir: Dir): number[][] {
  if (dir === "left") return [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]];
  if (dir === "right") return [[3, 2, 1, 0], [7, 6, 5, 4], [11, 10, 9, 8], [15, 14, 13, 12]];
  if (dir === "up") return [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15]];
  return [[12, 8, 4, 0], [13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3]];
}

function canMove(cells: number[]) {
  for (let i = 0; i < 16; i += 1) {
    if (cells[i] === 0) return true;
    if (i % 4 !== 3 && cells[i] === cells[i + 1]) return true;
    if (i < 12 && cells[i] === cells[i + 4]) return true;
  }
  return false;
}

export function move2048(board: Board2048, dir: Dir): Board2048 {
  if (board.over) return board;
  const cells = [...board.cells];
  let gained = 0;
  let moved = false;
  for (const indexes of linesFor(dir)) {
    const line = indexes.map((index) => cells[index]!);
    const result = slide(line);
    gained += result.gained;
    moved = moved || result.moved;
    indexes.forEach((index, i) => {
      cells[index] = result.line[i]!;
    });
  }
  const next: Board2048 = { ...board, cells, score: board.score + gained };
  if (moved) spawn(next);
  next.over = !canMove(next.cells);
  return next;
}

export type SnakeState = {
  cols: number;
  rows: number;
  body: Array<{ x: number; y: number }>;
  dir: Dir;
  food: { x: number; y: number };
  score: number;
  combo: number;
  alive: boolean;
  rng: () => number;
};

function placeFood(state: SnakeState) {
  const taken = new Set(state.body.map((part) => `${part.x},${part.y}`));
  const open: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < state.rows; y += 1) {
    for (let x = 0; x < state.cols; x += 1) {
      if (!taken.has(`${x},${y}`)) open.push({ x, y });
    }
  }
  state.food = open[Math.floor(state.rng() * open.length)] ?? { x: 0, y: 0 };
}

export function createSnake(seed: number, cols = 16, rows = 16): SnakeState {
  const state: SnakeState = {
    cols,
    rows,
    body: [{ x: 4, y: 8 }, { x: 3, y: 8 }, { x: 2, y: 8 }],
    dir: "right",
    food: { x: 10, y: 8 },
    score: 0,
    combo: 0,
    alive: true,
    rng: mulberry32(seed),
  };
  placeFood(state);
  return state;
}

const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

export function stepSnake(state: SnakeState, nextDir?: Dir): SnakeState {
  if (!state.alive) return state;
  const dir = nextDir && OPPOSITE[nextDir] !== state.dir ? nextDir : state.dir;
  const head = state.body[0]!;
  const delta = dir === "up" ? { x: 0, y: -1 } : dir === "down" ? { x: 0, y: 1 } : dir === "left" ? { x: -1, y: 0 } : { x: 1, y: 0 };
  const nx = head.x + delta.x;
  const ny = head.y + delta.y;
  const hitWall = nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows;
  const hitSelf = state.body.some((part) => part.x === nx && part.y === ny);
  if (hitWall || hitSelf) return { ...state, dir, alive: false, combo: 0 };
  const ate = nx === state.food.x && ny === state.food.y;
  const body = [{ x: nx, y: ny }, ...state.body];
  if (!ate) body.pop();
  const next: SnakeState = {
    ...state,
    dir,
    body,
    score: ate ? state.score + 10 + state.combo : state.score,
    combo: ate ? state.combo + 1 : 0,
  };
  if (ate) placeFood(next);
  return next;
}

export const STACK_COLS = 10;
export const STACK_ROWS = 18;

export type StackPiece = { id: number; cells: Array<[number, number]> };

const PIECES: Array<Array<[number, number]>> = [
  [[0, 1], [1, 1], [2, 1], [3, 1]],
  [[1, 0], [2, 0], [1, 1], [2, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
];

export type StackState = {
  grid: number[][];
  piece: StackPiece;
  x: number;
  y: number;
  score: number;
  lines: number;
  combo: number;
  over: boolean;
  rng: () => number;
  nextId: number;
};

function rotateCells(cells: Array<[number, number]>): Array<[number, number]> {
  return cells.map(([x, y]) => [2 - y, x] as [number, number]);
}

function fits(grid: number[][], cells: Array<[number, number]>, ox: number, oy: number) {
  return cells.every(([x, y]) => {
    const gx = ox + x;
    const gy = oy + y;
    return gx >= 0 && gx < STACK_COLS && gy < STACK_ROWS && (gy < 0 || grid[gy]![gx] === 0);
  });
}

function spawnPiece(state: StackState): StackPiece {
  const id = 1 + Math.floor(state.rng() * PIECES.length);
  return { id, cells: PIECES[id - 1]!.map((cell) => [...cell] as [number, number]) };
}

export function createStack(seed: number): StackState {
  const grid = Array.from({ length: STACK_ROWS }, () => Array.from({ length: STACK_COLS }, () => 0));
  const state: StackState = {
    grid,
    piece: { id: 1, cells: PIECES[0]! },
    x: 3,
    y: 0,
    score: 0,
    lines: 0,
    combo: 0,
    over: false,
    rng: mulberry32(seed),
    nextId: 1,
  };
  state.piece = spawnPiece(state);
  return state;
}

function lockPiece(state: StackState): StackState {
  const grid = state.grid.map((row) => [...row]);
  for (const [x, y] of state.piece.cells) {
    const gy = state.y + y;
    const gx = state.x + x;
    if (gy < 0) return { ...state, over: true };
    grid[gy]![gx] = state.piece.id;
  }
  const kept = grid.filter((row) => row.some((cell) => cell === 0));
  const cleared = STACK_ROWS - kept.length;
  while (kept.length < STACK_ROWS) kept.unshift(Array.from({ length: STACK_COLS }, () => 0));
  const combo = cleared > 0 ? state.combo + 1 : 0;
  const score = state.score + (cleared === 0 ? 8 : [0, 100, 300, 500, 800][cleared]! * combo);
  const next: StackState = { ...state, grid: kept, score, lines: state.lines + cleared, combo, x: 3, y: 0 };
  next.piece = spawnPiece(next);
  next.over = !fits(next.grid, next.piece.cells, next.x, next.y);
  return next;
}

export function moveStack(state: StackState, dx: number, dy: number): StackState {
  if (state.over) return state;
  if (fits(state.grid, state.piece.cells, state.x + dx, state.y + dy)) {
    return { ...state, x: state.x + dx, y: state.y + dy };
  }
  if (dy > 0) return lockPiece(state);
  return state;
}

export function rotateStack(state: StackState): StackState {
  if (state.over) return state;
  const cells = rotateCells(state.piece.cells);
  if (!fits(state.grid, cells, state.x, state.y)) return state;
  return { ...state, piece: { ...state.piece, cells } };
}

export function dropStack(state: StackState): StackState {
  let next = state;
  while (!next.over) {
    const moved = moveStack(next, 0, 1);
    if (moved.y === next.y && moved.grid === next.grid) return moved;
    if (moved.score !== next.score || moved.piece !== next.piece) return moved;
    next = moved;
  }
  return next;
}

export type MatchCell = number;
export type MatchState = {
  size: number;
  cells: MatchCell[];
  score: number;
  combo: number;
  rng: () => number;
};

function idx(size: number, x: number, y: number) {
  return y * size + x;
}

function fillMatch(state: MatchState) {
  for (let i = 0; i < state.cells.length; i += 1) {
    if (state.cells[i] === 0) state.cells[i] = 1 + Math.floor(state.rng() * 5);
  }
}

function findMatches(cells: number[], size: number): Set<number> {
  const hit = new Set<number>();
  for (let y = 0; y < size; y += 1) {
    let run = 1;
    for (let x = 1; x <= size; x += 1) {
      const same = x < size && cells[idx(size, x, y)] === cells[idx(size, x - 1, y)] && cells[idx(size, x, y)] !== 0;
      if (same) run += 1;
      else {
        if (run >= 3) for (let k = 0; k < run; k += 1) hit.add(idx(size, x - 1 - k, y));
        run = 1;
      }
    }
  }
  for (let x = 0; x < size; x += 1) {
    let run = 1;
    for (let y = 1; y <= size; y += 1) {
      const same = y < size && cells[idx(size, x, y)] === cells[idx(size, x, y - 1)] && cells[idx(size, x, y)] !== 0;
      if (same) run += 1;
      else {
        if (run >= 3) for (let k = 0; k < run; k += 1) hit.add(idx(size, x, y - 1 - k));
        run = 1;
      }
    }
  }
  return hit;
}

function collapse(state: MatchState) {
  const { size } = state;
  for (let x = 0; x < size; x += 1) {
    const stack: number[] = [];
    for (let y = size - 1; y >= 0; y -= 1) {
      const value = state.cells[idx(size, x, y)]!;
      if (value !== 0) stack.push(value);
    }
    for (let y = size - 1; y >= 0; y -= 1) {
      state.cells[idx(size, x, y)] = stack[size - 1 - y] ?? 0;
    }
  }
  fillMatch(state);
}

export function createMatch3(seed: number, size = 7): MatchState {
  const state: MatchState = { size, cells: Array.from({ length: size * size }, () => 0), score: 0, combo: 0, rng: mulberry32(seed) };
  fillMatch(state);
  let guard = 0;
  while (findMatches(state.cells, size).size > 0 && guard < 40) {
    state.cells = Array.from({ length: size * size }, () => 0);
    fillMatch(state);
    guard += 1;
  }
  return state;
}

export function swapMatch3(state: MatchState, a: number, b: number): MatchState {
  const size = state.size;
  const ax = a % size;
  const ay = Math.floor(a / size);
  const bx = b % size;
  const by = Math.floor(b / size);
  if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return state;
  const cells = [...state.cells];
  [cells[a], cells[b]] = [cells[b]!, cells[a]!];
  if (findMatches(cells, size).size === 0) return state;
  const next: MatchState = { ...state, cells, combo: 0 };
  let matches = findMatches(next.cells, size);
  while (matches.size > 0) {
    next.combo += 1;
    next.score += matches.size * 20 * next.combo;
    for (const index of matches) next.cells[index] = 0;
    collapse(next);
    matches = findMatches(next.cells, size);
  }
  return next;
}

export const SWEEP_SIZE = 8;
export const SWEEP_MINES = 10;

export type SweepState = {
  size: number;
  mines: boolean[];
  revealed: boolean[];
  flagged: boolean[];
  score: number;
  over: boolean;
  won: boolean;
  moves: number;
  seeded: boolean;
  rng: () => number;
};

export function createSweep(seed: number, size = SWEEP_SIZE): SweepState {
  const cells = size * size;
  return {
    size,
    mines: Array.from({ length: cells }, () => false),
    revealed: Array.from({ length: cells }, () => false),
    flagged: Array.from({ length: cells }, () => false),
    score: 0,
    over: false,
    won: false,
    moves: 0,
    seeded: false,
    rng: mulberry32(seed),
  };
}

function sweepNeighbors(size: number, index: number): number[] {
  const x = index % size;
  const y = Math.floor(index / size);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      out.push(ny * size + nx);
    }
  }
  return out;
}

export function sweepCount(state: SweepState, index: number): number {
  return sweepNeighbors(state.size, index).filter((neighbor) => state.mines[neighbor]).length;
}

function plantMines(state: SweepState, safeIndex: number) {
  const blocked = new Set([safeIndex, ...sweepNeighbors(state.size, safeIndex)]);
  const spots = state.mines.map((_, index) => index).filter((index) => !blocked.has(index));
  for (let i = spots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(state.rng() * (i + 1));
    [spots[i], spots[j]] = [spots[j]!, spots[i]!];
  }
  const mines = Array.from({ length: state.mines.length }, () => false);
  for (const index of spots.slice(0, SWEEP_MINES)) mines[index] = true;
  state.mines = mines;
  state.seeded = true;
}

function floodReveal(state: SweepState, index: number) {
  const stack = [index];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (state.revealed[current] || state.flagged[current]) continue;
    state.revealed[current] = true;
    if (state.mines[current]) continue;
    state.score += 10;
    if (sweepCount(state, current) === 0) {
      for (const neighbor of sweepNeighbors(state.size, current)) stack.push(neighbor);
    }
  }
}

function sweepCleared(state: SweepState) {
  return state.revealed.every((open, index) => open || state.mines[index]);
}

export function revealSweep(state: SweepState, index: number): SweepState {
  if (state.over || index < 0 || index >= state.revealed.length || state.flagged[index] || state.revealed[index]) return state;
  const next: SweepState = {
    ...state,
    mines: [...state.mines],
    revealed: [...state.revealed],
    flagged: [...state.flagged],
    moves: state.moves + 1,
  };
  if (!next.seeded) plantMines(next, index);
  if (next.mines[index]) {
    next.revealed[index] = true;
    next.over = true;
    next.won = false;
    return next;
  }
  floodReveal(next, index);
  if (sweepCleared(next)) {
    next.over = true;
    next.won = true;
    next.score += 200;
  }
  return next;
}

export function flagSweep(state: SweepState, index: number): SweepState {
  if (state.over || index < 0 || index >= state.flagged.length || state.revealed[index]) return state;
  const flagged = [...state.flagged];
  flagged[index] = !flagged[index];
  return { ...state, flagged, moves: state.moves + 1 };
}

export type HiloState = {
  card: number;
  score: number;
  combo: number;
  moves: number;
  over: boolean;
  rng: () => number;
};

export function createHilo(seed: number): HiloState {
  const rng = mulberry32(seed);
  return { card: 1 + Math.floor(rng() * 13), score: 0, combo: 0, moves: 0, over: false, rng };
}

export function guessHilo(state: HiloState, call: "higher" | "lower"): HiloState {
  if (state.over) return state;
  let nextCard = 1 + Math.floor(state.rng() * 13);
  if (nextCard === state.card) nextCard = nextCard === 13 ? 12 : nextCard + 1;
  const higher = nextCard > state.card;
  const hit = call === "higher" ? higher : !higher;
  const combo = hit ? state.combo + 1 : 0;
  const moves = state.moves + 1;
  return {
    card: nextCard,
    score: hit ? state.score + 20 + combo * 8 : state.score,
    combo,
    moves,
    over: !hit || moves >= 24,
    rng: state.rng,
  };
}

export type DiceState = {
  dice: number[];
  held: boolean[];
  rollsLeft: number;
  target: number;
  score: number;
  moves: number;
  over: boolean;
  rng: () => number;
};

function rollFace(rng: () => number) {
  return 1 + Math.floor(rng() * 6);
}

export function createDice(seed: number): DiceState {
  const rng = mulberry32(seed);
  return {
    dice: Array.from({ length: 5 }, () => rollFace(rng)),
    held: Array.from({ length: 5 }, () => false),
    rollsLeft: 2,
    target: 18 + Math.floor(rng() * 8),
    score: 0,
    moves: 1,
    over: false,
    rng,
  };
}

export function toggleDiceHold(state: DiceState, index: number): DiceState {
  if (state.over || index < 0 || index >= state.held.length) return state;
  const held = [...state.held];
  held[index] = !held[index];
  return { ...state, held };
}

export function scoreDiceHand(dice: number[], target: number): number {
  const sum = dice.reduce((total, face) => total + face, 0);
  const counts = Array.from({ length: 7 }, () => 0);
  for (const face of dice) counts[face] += 1;
  const best = Math.max(...counts);
  const closeness = Math.max(0, 40 - Math.abs(sum - target) * 6);
  return sum * 4 + best * 18 + closeness;
}

export function rerollDice(state: DiceState): DiceState {
  if (state.over) return state;
  if (state.rollsLeft <= 0) {
    return { ...state, score: scoreDiceHand(state.dice, state.target), over: true };
  }
  const dice = state.dice.map((face, index) => (state.held[index] ? face : rollFace(state.rng)));
  const rollsLeft = state.rollsLeft - 1;
  const moves = state.moves + 1;
  const done = rollsLeft <= 0;
  return {
    ...state,
    dice,
    rollsLeft,
    moves,
    score: done ? scoreDiceHand(dice, state.target) : state.score,
    over: done,
  };
}

export function settleDice(state: DiceState): DiceState {
  if (state.over) return state;
  return { ...state, score: scoreDiceHand(state.dice, state.target), over: true };
}

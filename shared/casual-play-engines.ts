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
  const ate = nx === state.food.x && ny === state.food.y;
  // The tail moves away on a normal step, so entering its current cell is legal.
  const occupied = ate ? state.body : state.body.slice(0, -1);
  const hitSelf = occupied.some((part) => part.x === nx && part.y === ny);
  if (hitWall || hitSelf) return { ...state, dir, alive: false, combo: 0 };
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
  const maxY = Math.max(...cells.map(([, y]) => y));
  return cells.map(([x, y]) => [maxY - y, x] as [number, number]);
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
  if (state.over || state.piece.id === 2) return state;
  const cells = rotateCells(state.piece.cells);
  // Small wall kicks keep rotations usable near the sides and on uneven stacks.
  const offsets: Array<[number, number]> = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]];
  for (const [dx, dy] of offsets) {
    if (fits(state.grid, cells, state.x + dx, state.y + dy)) {
      return { ...state, piece: { ...state.piece, cells }, x: state.x + dx, y: state.y + dy };
    }
  }
  return state;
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

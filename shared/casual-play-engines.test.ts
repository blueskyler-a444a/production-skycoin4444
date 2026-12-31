import { describe, expect, it } from "vitest";
import { createSnake, stepSnake, create2048, move2048, createStack, rotateStack } from "./casual-play-engines";

describe("casual game mechanics", () => {
  it("allows Snake to move into the tail cell when the tail vacates", () => {
    const state = {
      cols: 4,
      rows: 4,
      body: [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 1 }],
      dir: "right" as const,
      food: { x: 0, y: 0 },
      score: 0,
      combo: 0,
      alive: true,
      rng: () => 0.5,
    };
    const next = stepSnake(state);
    expect(next.alive).toBe(true);
    expect(next.body[0]).toEqual({ x: 2, y: 1 });
    expect(next.body).toHaveLength(4);
  });

  it("ignores a Snake direction reversal", () => {
    const state = createSnake(7);
    const next = stepSnake(state, "left");
    expect(next.alive).toBe(true);
    expect(next.dir).toBe("right");
    expect(next.body[0]).toEqual({ x: 5, y: 8 });
  });

  it("does not spawn a new 2048 tile when a move changes nothing", () => {
    const board = create2048(123);
    const blocked = {
      ...board,
      cells: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536],
      over: false,
    };
    const next = move2048(blocked, "left");
    expect(next.cells).toEqual(blocked.cells);
    expect(next.score).toBe(blocked.score);
  });

  it("keeps the square Stack piece stable when rotated", () => {
    const state = createStack(1);
    const square = { ...state, piece: { id: 2, cells: [[1, 0], [2, 0], [1, 1], [2, 1]] as Array<[number, number]> } };
    expect(rotateStack(square)).toBe(square);
  });
});

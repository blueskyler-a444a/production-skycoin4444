import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Quick Play passes stable callbacks into interval- and animation-driven games", () => {
  const play = read("client/src/pages/PlayGame.tsx");
  assert.match(play, /const finishRef = useRef\(finish\)/);
  assert.match(play, /finishRef\.current = finish/);
  assert.match(play, /const finishGame = useCallback\(/);
  assert.match(play, /onFinish: finishGame/);
  assert.match(play, /\[finishGame, muted, reducedMotion, seed\]/);
});

test("Match 3 round clock is one-shot and reads the latest score at timeout", () => {
  const match3 = read("client/src/games/GameMatch3.tsx");
  assert.match(match3, /const latestState = useRef\(state\)/);
  assert.match(match3, /latestState\.current = state/);
  assert.match(match3, /const finishRef = useRef\(onFinish\)/);
  assert.match(match3, /finishRef\.current = onFinish/);
  assert.match(match3, /setTimeout\([\s\S]*?60_000\)/);
  assert.match(match3, /\}, \[\]\);/);
  assert.doesNotMatch(match3, /Date\.now\(\) - started\.current/);
});

test("frame and timer game loops retain their effects when HUD updates", () => {
  const snake = read("client/src/games/GameSnake.tsx");
  const flap = read("client/src/games/GameFlap.tsx");
  const runner = read("client/src/games/GameRunner.tsx");
  assert.match(snake, /\}, \[muted, onFinish, onHud\]\);/);
  assert.match(flap, /\}, \[appRef, muted, onFinish, onHud\]\);/);
  assert.match(runner, /\}, \[appRef, muted, onFinish, onHud\]\);/);
  const play = read("client/src/pages/PlayGame.tsx");
  assert.match(play, /const finishGame = useCallback\(/);
  assert.match(play, /onHud: setHud/);
});

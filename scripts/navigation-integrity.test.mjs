import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const navigation = readFileSync(new URL("../client/src/lib/navRegistry.ts", import.meta.url), "utf8");

const registeredRoutes = new Set(
  [...app.matchAll(/<Route\s+path=["']([^"']+)["']/g)].map((match) => match[1]),
);

const navigationItems = [...navigation.matchAll(/\{\s*id:\s*"([^"]+)"([\s\S]*?)\n\s*\},/g)]
  .map((match) => {
    const body = match[2];
    const path = body.match(/\bpath:\s*"([^"]+)"/)?.[1];
    const primary = body.match(/\bshowInPrimaryNav:\s*(true|false)/)?.[1] === "true";
    const mobile = body.match(/\bshowInMobileBar:\s*(true|false)/)?.[1] === "true";
    return { id: match[1], path, visible: primary || mobile };
  })
  .filter((item) => item.visible);

test("every primary and mobile navigation destination has an explicit app route", () => {
  assert.ok(navigationItems.length > 0, "expected visible navigation items to be discovered");
  const missing = navigationItems.filter((item) => !item.path || !registeredRoutes.has(item.path));
  assert.deepEqual(missing, [], "visible navigation destinations must resolve to registered routes");
});

test("visible navigation item IDs are unique", () => {
  const ids = navigationItems.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length, "visible navigation IDs must be unique");
});

test("visible navigation paths are unique", () => {
  const paths = navigationItems.map((item) => item.path);
  assert.equal(new Set(paths).size, paths.length, "visible navigation paths must be unique");
});

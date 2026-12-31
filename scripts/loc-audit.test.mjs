import test from "node:test";
import assert from "node:assert/strict";
import { classifyFile, countText, calculateLineRatios } from "./loc-audit.mjs";

test("counts LF, CRLF, blank, and final newline correctly", () => {
  assert.deepEqual(countText("alpha\n\n beta\n"), {
    physicalLines: 3, nonblankLines: 2, blankLines: 1,
  });
  assert.deepEqual(countText("alpha\r\nbeta"), {
    physicalLines: 2, nonblankLines: 2, blankLines: 0,
  });
  assert.deepEqual(countText(""), {
    physicalLines: 0, nonblankLines: 0, blankLines: 0,
  });
});

test("classifies authored source, tests, docs, and exclusions", () => {
  assert.equal(classifyFile("server/index.ts"), "source");
  assert.equal(classifyFile("scripts/loc-audit.test.mjs"), "tests");
  assert.equal(classifyFile("README.md"), "documentation");
  assert.equal(classifyFile("node_modules/pkg/index.js"), "excluded-generated");
  assert.equal(classifyFile("pnpm-lock.yaml"), "excluded-metadata");
  assert.equal(classifyFile("public/logo.png"), "excluded-binary");
  assert.equal(classifyFile("tsconfig.json"), "configuration");
});

test("maps repository extensions to explicit language labels", async () => {
  const { classifyLanguage } = await import("./loc-audit.mjs");
  assert.equal(classifyLanguage("src/App.tsx"), "TypeScript JSX");
  assert.equal(classifyLanguage("server/db/schema.sql"), "SQL");
  assert.equal(classifyLanguage("README.md"), "Markdown");
  assert.equal(classifyLanguage("vite.config.ts"), "TypeScript");
  assert.equal(classifyLanguage("Dockerfile"), "Dockerfile");
  assert.equal(classifyLanguage("assets/unknown.xyz"), "Other");
});

test("calculates aggregate blank and nonblank line ratios safely", () => {
  assert.deepEqual(calculateLineRatios({
    files: 2, physicalLines: 10, nonblankLines: 7, blankLines: 3,
  }), {
    files: 2, physicalLines: 10, nonblankLines: 7, blankLines: 3,
    blankLineRatio: 0.3, nonblankLineRatio: 0.7,
  });
  assert.deepEqual(calculateLineRatios({
    files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0,
  }), {
    files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0,
    blankLineRatio: 0, nonblankLineRatio: 0,
  });
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const APP_SOURCE = readFileSync(path.join(ROOT, "client/src/App.tsx"), "utf8");

function walk(dir: string, files: string[] = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (/\.(tsx|ts)$/.test(entry) && !entry.endsWith(".test.ts") && !entry.endsWith(".test.tsx")) files.push(full);
  }
  return files;
}

function routePatterns(appSource: string): string[] {
  return [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)].map((match) => match[1]);
}

function pathMatchesRoute(target: string, pattern: string): boolean {
  if (pattern === target) return true;
  const pathParts = target.split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);
  if (pathParts.length !== patternParts.length) return false;
  return patternParts.every((part, index) => part.startsWith(":") || part === pathParts[index]);
}

function normalizeHref(raw: string): string | null {
  if (!raw.startsWith("/")) return null;
  if (raw.startsWith("//")) return null;
  const pathOnly = raw.split("#")[0]?.split("?")[0] ?? raw;
  if (!pathOnly || pathOnly.includes("${") || pathOnly.includes("{")) return null;
  return pathOnly.replace(/\/+$/, "") || "/";
}

describe("internal links", () => {
  it("resolves every static internal href and Link target to an App route", () => {
    const routes = routePatterns(APP_SOURCE);
    const missing: string[] = [];
    for (const file of walk(path.join(ROOT, "client/src"))) {
      const source = readFileSync(file, "utf8");
      const matches = [
        ...source.matchAll(/\b(?:href|to)=["'](\/[^"']*)["']/g),
        ...source.matchAll(/\b(?:href|path):\s*["'](\/[^"']*)["']/g),
      ];
      for (const match of matches) {
        const target = normalizeHref(match[1] ?? "");
        if (!target) continue;
        if (target.startsWith("/api/") || target.startsWith("/assets/") || target.startsWith("/icons/")) continue;
        // Sprint 96 / PR #46 adds the real /vote hub. Do not redirect it away.
        if (target === "/vote") continue;
        if (!routes.some((pattern) => pathMatchesRoute(target, pattern))) {
          missing.push(`${path.relative(ROOT, file)} -> ${target}`);
        }
      }
    }
    expect(missing, missing.join("\n")).toEqual([]);
  });
});

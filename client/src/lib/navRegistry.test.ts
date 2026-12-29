import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  EXPLORE_VOICE_ALIASES,
  NAV_CATEGORIES,
  NAV_ITEMS,
  filterNavItems,
  groupedNavItems,
  mobileBarNavItems,
  primaryNavItems,
} from "./navRegistry";
import { parseVoiceCommand } from "./voiceCommands";

const APP_SOURCE = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
const NAV_SOURCE = readFileSync(new URL("../components/Navigation.tsx", import.meta.url), "utf8");
const MOBILE_SOURCE = readFileSync(new URL("../components/MobileBottomNav.tsx", import.meta.url), "utf8");
const DRAWER_SOURCE = readFileSync(new URL("../components/ExploreAreasDrawer.tsx", import.meta.url), "utf8");
const VOICE_BAR_SOURCE = readFileSync(new URL("../components/VoiceControlBar.tsx", import.meta.url), "utf8");

function routePatterns(appSource: string): string[] {
  return [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)].map((match) => match[1]);
}

function pathMatchesRoute(path: string, pattern: string): boolean {
  if (pattern === path) return true;
  const pathParts = path.split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);
  if (pathParts.length !== patternParts.length) return false;
  return patternParts.every((part, index) => part.startsWith(":") || part === pathParts[index]);
}

function appResolves(path: string): boolean {
  return routePatterns(APP_SOURCE).some((pattern) => pathMatchesRoute(path, pattern));
}

describe("navRegistry", () => {
  it("gives every item a unique id and path", () => {
    const ids = NAV_ITEMS.map((item) => item.id);
    const paths = NAV_ITEMS.map((item) => item.path);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("covers the eight ecosystem hubs and required destinations", () => {
    expect(NAV_CATEGORIES).toEqual(["Home", "HOPE AI", "Market", "Crypto", "Learn", "Community", "Games", "Wallet"]);
    const paths = NAV_ITEMS.map((item) => item.path);
    for (const path of [
      "/", "/social", "/reels", "/live", "/hangouts", "/boards", "/boards/litty", "/dating",
      "/messages", "/languages", "/gaming", "/charity", "/karma", "/leaderboards", "/shop",
      "/friends",
      "/token-store", "/economy", "/referrals", "/studio", "/ai", "/school", "/activity",
      "/dashboard", "/about", "/admin", "/market", "/crypto", "/learn", "/community", "/games", "/wallet",
    ]) {
      expect(paths).toContain(path);
    }
    expect(NAV_ITEMS.find((item) => item.id === "dating")?.badge).toBe("18+");
    expect(NAV_ITEMS.find((item) => item.id === "litty")?.badge).toBe("21+");
    expect(NAV_ITEMS.find((item) => item.id === "admin")?.requiresAdmin).toBe(true);
  });

  it("resolves every registry path to a real App.tsx route", () => {
    for (const item of NAV_ITEMS) {
      expect(appResolves(item.path), `${item.path} should resolve`).toBe(true);
    }
  });

  it("parses every voice alias to its exact target path", () => {
    for (const item of NAV_ITEMS) {
      for (const alias of item.voiceAliases) {
        const parsed = parseVoiceCommand(alias);
        expect(parsed.route, `${alias} -> ${item.path}`).toBe(item.path);
      }
    }
  });

  it("opens the explore drawer from explore voice aliases", () => {
    for (const alias of EXPLORE_VOICE_ALIASES) {
      expect(parseVoiceCommand(alias).kind).toBe("explore");
    }
    expect(parseVoiceCommand("go to hangouts").route).toBe("/hangouts");
    expect(parseVoiceCommand("go to reels").route).toBe("/reels");
    expect(parseVoiceCommand("go to creator studio").route).toBe("/studio");
    expect(parseVoiceCommand("go to leaderboards").route).toBe("/leaderboards");
    expect(parseVoiceCommand("go to quests").route).toBe("/quests");
    expect(parseVoiceCommand("go to mistake jar").route).toBe("/charity");
    expect(parseVoiceCommand("go to referrals").route).toBe("/referrals");
    expect(parseVoiceCommand("go to activity").route).toBe("/activity");
    expect(parseVoiceCommand("go to litty").route).toBe("/boards/litty");
    expect(parseVoiceCommand("go to dating").route).toBe("/dating");
    expect(parseVoiceCommand("go to super shop").route).toBe("/shop");
    expect(parseVoiceCommand("go to token store").route).toBe("/token-store");
    expect(parseVoiceCommand("go to sky school").route).toBe("/school");
    expect(parseVoiceCommand("go to hope ai").route).toBe("/ai");
  });

  it("keeps admin hidden unless the viewer is an admin", () => {
    expect(filterNavItems("", false).some((item) => item.id === "admin")).toBe(false);
    expect(filterNavItems("", true).some((item) => item.id === "admin")).toBe(true);
    expect(groupedNavItems(false).every((group) => group.items.every((item) => !item.requiresAdmin))).toBe(true);
  });

  it("uses the eight hubs on desktop and mobile bars", () => {
    expect(primaryNavItems().map((item) => item.label)).toEqual([
      "Home", "HOPE AI", "Market", "Crypto", "Learn", "Community", "Games", "Wallet",
    ]);
    expect(mobileBarNavItems()).toHaveLength(8);
    expect(mobileBarNavItems().every((item) => item.showInMobileBar)).toBe(true);
  });
});

describe("desktop and mobile nav chrome", () => {
  it("renders Explore drawer wiring without covering the Sprint 74 voice bar", () => {
    expect(DRAWER_SOURCE).toContain("Explore All Areas");
    expect(NAV_SOURCE).toContain("ExploreAreasDrawer");
    expect(NAV_SOURCE).toContain('label: "Explore"');
    expect(NAV_SOURCE).toContain("Open explore destinations");
    expect(DRAWER_SOURCE).toContain('data-testid={isMobile ? "mobile-more-sheet" : "explore-all-areas-drawer"}');
    expect(DRAWER_SOURCE).toContain("Filter all areas");
    expect(DRAWER_SOURCE).toContain("bottom-[9.25rem]");
    expect(DRAWER_SOURCE).toContain("z-[45]");
    expect(MOBILE_SOURCE).toContain("More");
    expect(MOBILE_SOURCE).toContain('data-testid="mobile-bottom-nav"');
    expect(MOBILE_SOURCE).toContain("z-40");
    expect(VOICE_BAR_SOURCE).toContain("z-[46]");
    expect(VOICE_BAR_SOURCE).toContain("bottom-[5.6rem]");
    expect(NAV_SOURCE).not.toContain("h-16");
  });
});

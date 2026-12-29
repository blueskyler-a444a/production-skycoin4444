import { describe, expect, it } from "vitest";
import { NAV_ITEMS } from "./navRegistry";
import { filterSearchCatalog, liveSearchEntries, staticSearchCatalog } from "./searchCatalog";

describe("searchCatalog", () => {
  it("includes every nav registry route plus games, courses, shop, bounties, and causes", () => {
    const catalog = staticSearchCatalog();
    for (const item of NAV_ITEMS) {
      expect(catalog.some((entry) => entry.href === item.path), item.path).toBe(true);
    }
    expect(filterSearchCatalog("quest", catalog).some((entry) => entry.href === "/quests")).toBe(false);
    expect(catalog.some((entry) => entry.href === "/game/blackjack")).toBe(true);
    expect(catalog.some((entry) => entry.kind === "course")).toBe(true);
    expect(catalog.some((entry) => entry.kind === "shop")).toBe(true);
    expect(catalog.some((entry) => entry.kind === "cause")).toBe(true);
    expect(catalog.some((entry) => entry.kind === "bounty")).toBe(true);
  });

  it("finds blackjack first among featured empty-query results", () => {
    const results = filterSearchCatalog("", staticSearchCatalog());
    expect(results[0]?.href).toBe("/game/blackjack");
  });

  it("matches live squads and bounties without inventing rows", () => {
    const live = liveSearchEntries({
      squads: [{ squadId: 7, name: "Night Owls", tag: "OWLS", motto: "Study then give" }],
      bounties: [{ id: 3, title: "Fix the docs", description: "Patch README", category: "code-help" }],
    });
    const hits = filterSearchCatalog("owls", [...staticSearchCatalog(), ...live]);
    expect(hits.some((entry) => entry.id === "squad-7")).toBe(true);
    expect(filterSearchCatalog("docs", [...staticSearchCatalog(), ...live]).some((entry) => entry.id === "bounty-3")).toBe(true);
  });

  it("hides admin unless the viewer is an admin", () => {
    expect(filterSearchCatalog("admin", staticSearchCatalog(), false).some((entry) => entry.href === "/admin")).toBe(false);
    expect(filterSearchCatalog("admin", staticSearchCatalog(), true).some((entry) => entry.href === "/admin")).toBe(true);
  });
});

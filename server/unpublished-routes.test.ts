import { describe, expect, it } from "vitest";
import { sitemapXml } from "../shared/seo";
import { routeMetaForPath } from "../shared/route-meta";
import { isUnpublishedPath, unpublishedConcretePaths, unpublishedRouteLabel, UNPUBLISHED_ROUTE_PATHS } from "../shared/unpublished-routes";

describe("unpublished routes", () => {
  it("covers the simulated preview catalog and keeps live pages indexable", () => {
    expect(UNPUBLISHED_ROUTE_PATHS.length).toBeGreaterThanOrEqual(159);
    expect(isUnpublishedPath("/quests")).toBe(true);
    expect(isUnpublishedPath("/video-chat/alex")).toBe(true);
    expect(isUnpublishedPath("/shop")).toBe(false);
    expect(isUnpublishedPath("/game/blackjack")).toBe(false);
    expect(isUnpublishedPath("/search")).toBe(false);
  });

  it("marks unpublished pages noindex and keeps them out of the sitemap", () => {
    expect(routeMetaForPath("/quests").robots).toBe("noindex, nofollow");
    expect(routeMetaForPath("/shop").robots).toBeUndefined();
    const xml = sitemapXml("https://skycoin4444.com", "2026-12-29");
    expect(xml).toContain("https://skycoin4444.com/shop");
    expect(xml).not.toContain("https://skycoin4444.com/quests");
    expect(xml).not.toContain("/creator-studio");
  });

  it("keeps concrete unpublished paths listable for Explore and the platform map", () => {
    expect(unpublishedConcretePaths()).toContain("/quests");
    expect(unpublishedConcretePaths().some((path) => path.includes(":"))).toBe(false);
    expect(unpublishedRouteLabel("/creator-studio")).toBe("Creator Studio");
  });
});

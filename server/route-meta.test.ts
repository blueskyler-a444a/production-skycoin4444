import { describe, expect, it } from "vitest";
import { injectRouteMeta, requestPathname, routeMetaForPath } from "../shared/route-meta";

const SHELL = `<!doctype html><html><head>
    <title>SKYCOIN4444 — Learn, Create, Connect & Play</title>
    <meta name="description" content="old" />
    <meta property="og:title" content="old" />
  </head><body></body></html>`;

describe("route-meta", () => {
  it("returns per-route titles for hangouts, shop, and quick play", () => {
    expect(routeMetaForPath("/hangouts").title).toMatch(/Hangout/);
    expect(routeMetaForPath("/shop").title).toMatch(/Super Shop/);
    expect(routeMetaForPath("/game/blackjack").title).not.toMatch(/Blackjack/);
    expect(routeMetaForPath("/play").title).toMatch(/Quick Play/);
    expect(routeMetaForPath("/play/snake").title).toMatch(/Snake/);
  });

  it("injects Open Graph and Twitter tags with an absolute image", () => {
    const html = injectRouteMeta(SHELL, "/charity", "https://skycoin4444.com");
    expect(html).toContain("<title>Charity &amp; Mistake Jar · SKYCOIN4444</title>");
    expect(html).toContain('property="og:image" content="https://skycoin4444.com/og-image.png"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('property="og:url" content="https://skycoin4444.com/charity"');
    expect(html).toContain('rel="canonical" href="https://skycoin4444.com/charity"');
    expect(html).toContain("application/ld+json");
  });

  it("reads the original request path instead of an Express mount path", () => {
    expect(requestPathname({ originalUrl: "/hangouts?x=1", path: "/" })).toBe("/hangouts");
  });

  it("marks the secret Family Constellation page noindex", () => {
    expect(routeMetaForPath("/stars").robots).toBe("noindex, nofollow");
    const html = injectRouteMeta(SHELL, "/stars", "https://skycoin4444.com");
    expect(html).toContain('name="robots" content="noindex, nofollow"');
  });
});

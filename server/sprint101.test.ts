import { describe, expect, it } from "vitest";
import { findBlockedBrands } from "@shared/brand-blocklist";
import { parseDhgateListingHtml, parseDhgateProductApi, reviewParsedListing } from "@shared/dhgate-listing";
import { quoteBundle, getShopBundle } from "@shared/shop-bundles";
import { signDownloadClaims, verifyDownloadClaims } from "@shared/download-signing";
import { renderTextPdf, buildStoreZip } from "./pdf-zip";

const SECRET = "sprint101-test-secret-key";

describe("brand blocklist", () => {
  it("blocks Nike, Gucci, Apple, Disney, and NFL listings", () => {
    expect(findBlockedBrands("Nike Air running shoes").blocked).toBe(true);
    expect(findBlockedBrands("Gucci inspired belt").matches).toContain("gucci");
    expect(findBlockedBrands("Apple AirPods case").blocked).toBe(true);
    expect(findBlockedBrands("Disney princess backpack").blocked).toBe(true);
    expect(findBlockedBrands("NFL team hoodie").blocked).toBe(true);
  });

  it("allows unbranded generic goods", () => {
    expect(findBlockedBrands("plain canvas tote bag", "unbranded").blocked).toBe(false);
    expect(findBlockedBrands("plain cotton tote with reinforced handles").blocked).toBe(false);
  });
});

describe("DHgate importer parsing", () => {
  const html = `
    <html><head>
      <title>Plain canvas tote bag | DHgate</title>
      <meta property="og:title" content="Plain canvas tote bag" />
      <meta property="og:description" content="Unbranded cotton tote" />
      <meta property="og:image" content="https://image.dhgate.com/webp/m/0x0/tote.jpg" />
    </head>
    <body>
      <span>US $3.40</span>
      <script>{"attrValName":"Natural","price":"3.40"}</script>
      <img src="https://www.dhresource.com/0x0/tote-side.jpg" />
    </body></html>
  `;

  it("parses title, price, variants, and DHgate image hosts from listing HTML", () => {
    const listing = parseDhgateListingHtml(html, "https://www.dhgate.com/product/plain-canvas-tote/123456789.html");
    expect(listing.title).toBe("Plain canvas tote bag");
    expect(listing.priceCents).toBe(340);
    expect(listing.itemCode).toBe("123456789");
    expect(listing.imageUrls.length).toBeGreaterThan(0);
    expect(listing.imageUrls.every((url) => url.includes("dhgate.com") || url.includes("dhresource.com"))).toBe(true);
    expect(reviewParsedListing(listing).ok).toBe(true);
  });

  it("parses official product API payloads and rejects branded titles", () => {
    const listing = parseDhgateProductApi({
      product: {
        itemBase: { itemName: "Nike mesh sneakers", minPrice: "12.00" },
        itemImgList: [{ imgUrl: "f2/albu/tote.jpg" }],
        itemSkuList: [{ skuCode: "A1", retailPrice: "12.00" }],
      },
    }, "https://www.dhgate.com/product/mesh-sneakers/987654321.html");
    expect(listing.imageUrls[0]).toContain("image.dhgate.com");
    expect(reviewParsedListing(listing).ok).toBe(false);
  });
});

describe("download link signing and expiry", () => {
  it("accepts a fresh signature and rejects expiry or tampering", () => {
    const claims = { sku: "SO-DEVOPS-STARTER", userId: 7, file: "devops-starter-kit.pdf", exp: 2_000_000_000 };
    const sig = signDownloadClaims(claims, SECRET);
    expect(verifyDownloadClaims(claims, sig, 1_900_000_000, SECRET).ok).toBe(true);
    expect(verifyDownloadClaims(claims, sig, 2_000_000_001, SECRET)).toEqual({ ok: false, reason: "expired" });
    expect(verifyDownloadClaims({ ...claims, userId: 8 }, sig, 1_900_000_000, SECRET).ok).toBe(false);
  });
});

describe("bundle pricing", () => {
  it("applies the bundle discount and adds the combined shipping estimate", () => {
    const bundle = getShopBundle("home-office-upgrade");
    expect(bundle).toBeTruthy();
    const quote = quoteBundle(bundle!);
    expect(quote.discountCents).toBe(Math.round(quote.retailSubtotalCents * bundle!.discountBps / 10_000));
    expect(quote.bundlePriceCents).toBe(quote.retailSubtotalCents - quote.discountCents);
    expect(quote.estimatedTotalCents).toBe(quote.bundlePriceCents + quote.shippingEstimateCents);
    expect(quote.items).toHaveLength(4);
  });
});

describe("original file renderers", () => {
  it("writes a PDF header and a ZIP local-file signature", () => {
    const pdf = renderTextPdf("DevOps Starter Kit", "Line one\nLine two");
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    const zip = buildStoreZip([{ name: "readme.md", data: Buffer.from("# hi") }]);
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
  });
});

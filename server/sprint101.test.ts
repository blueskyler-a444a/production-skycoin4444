import { describe, expect, it } from "vitest";
import { findBlockedBrands } from "@shared/brand-blocklist";
import { parseDhgateListingHtml, parseDhgateProductApi, reviewParsedListing } from "@shared/dhgate-listing";
import { quoteBundle, getShopBundle } from "@shared/shop-bundles";
import { signDownloadClaims, verifyDownloadClaims } from "@shared/download-signing";
import { renderTextPdf, buildStoreZip } from "./pdf-zip";
import { BAG_IMPORTS, BESTSELLER_IMPORTS, DHGATE_SHOP_IMPORTS, LIGHT_IMPORTS, charmPriceCentsFromCostUsd, listSupplierProfiles } from "@shared/dhgate-shop-imports";
import { UNPUBLISHED_BESTSELLER_ITEM_CODES } from "@shared/dhgate-bestsellers";
import { DROPSHIP_CATALOG, DROPSHIP_CATEGORIES } from "@shared/dropship-catalog";
import { calculateProposedMarketplaceSplit } from "@shared/supplier-catalog-policy";

const SECRET = "sprint101-test-secret-key";

describe("brand blocklist", () => {
  it("blocks Nike, Gucci, Apple, Disney, and NFL listings", () => {
    expect(findBlockedBrands("Nike Air running shoes").blocked).toBe(true);
    expect(findBlockedBrands("Gucci inspired belt").matches).toContain("gucci");
    expect(findBlockedBrands("Apple AirPods case").blocked).toBe(true);
    expect(findBlockedBrands("Disney princess backpack").blocked).toBe(true);
    expect(findBlockedBrands("NFL team hoodie").blocked).toBe(true);
    expect(findBlockedBrands("Miu Miu shoulder bag").blocked).toBe(true);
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

describe("DHgate shop imports", () => {
  it("prices bags at cost_min times 1.44 rounded to .99 and keeps clean titles", () => {
    expect(charmPriceCentsFromCostUsd(17.94)).toBe(2599);
    expect(BAG_IMPORTS).toHaveLength(6);
    expect(BAG_IMPORTS.every((item) => item.sku.startsWith("DS-BEST-"))).toBe(true);
    expect(findBlockedBrands("Coach shoulder bag").blocked).toBe(true);
    expect(LIGHT_IMPORTS.length).toBeGreaterThanOrEqual(7);
    expect(LIGHT_IMPORTS.filter((item) => item.sku.startsWith("DS-LED-"))).toHaveLength(7);
    for (const item of [...BAG_IMPORTS, ...LIGHT_IMPORTS]) {
      expect(item.title.toLowerCase()).not.toContain("designer");
      expect(findBlockedBrands(item.title, item.supplierStore).blocked).toBe(false);
    }
    expect(LIGHT_IMPORTS.find((item) => item.sku === "DS-LED-NEON")?.retailPriceCents).toBe(1099);
  });

  it("publishes the later DHgate batches as unbranded imports with supplier profiles", () => {
    expect(DHGATE_SHOP_IMPORTS.length).toBeGreaterThanOrEqual(110);
    expect(DHGATE_SHOP_IMPORTS.some((item) => item.sku === "DS-BAG-PINK" || item.sku === "DS-PHONECAS-1105099053")).toBe(false);
    for (const item of DHGATE_SHOP_IMPORTS) {
      expect(item.title.toLowerCase()).not.toContain("designer");
      expect(findBlockedBrands(item.title, item.supplierStore, item.supplierUrl).blocked).toBe(false);
      expect(item.supplierUrl.startsWith("https://www.dhgate.com/")).toBe(true);
    }
    expect(BESTSELLER_IMPORTS.length).toBe(137);
    expect(BESTSELLER_IMPORTS.every((item) => item.bestSeller && item.retailPriceCents === charmPriceCentsFromCostUsd(item.supplierCostCents / 100))).toBe(true);
    expect(BESTSELLER_IMPORTS.every((item) => item.retailPriceCents % 100 === 99)).toBe(true);
    expect(UNPUBLISHED_BESTSELLER_ITEM_CODES.every((code) => !DHGATE_SHOP_IMPORTS.some((item) => item.itemCode === code))).toBe(true);
    expect(DROPSHIP_CATEGORIES.some((item) => item.id === "jewelry")).toBe(true);
    expect(DROPSHIP_CATALOG.filter((item) => item.bestSeller).length).toBe(BESTSELLER_IMPORTS.length);
    expect(listSupplierProfiles().length).toBeGreaterThan(10);
    const split = calculateProposedMarketplaceSplit(10000);
    expect(split.platformCommissionCents).toBe(4400);
    expect(split.supplierShareCents).toBe(5600);
    expect(split.status).toBe("proposed_not_settled");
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

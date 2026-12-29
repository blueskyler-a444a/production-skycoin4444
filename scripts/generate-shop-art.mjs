import { mkdirSync, writeFileSync } from "node:fs";
import { DROPSHIP_CATALOG } from "../shared/dropship-catalog.ts";
import { SUPER_SHOP_CATALOG } from "../shared/super-shop-catalog.ts";

const outDir = new URL("../client/public/shop/", import.meta.url);
mkdirSync(outDir, { recursive: true });

function svg({ sku, title, glyph, accent, view }) {
  const bg = view === "detail" ? "#071018" : view === "pack" ? "#0b1220" : "#08141c";
  const ring = view === "pack" ? 118 : 96;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640" role="img" aria-label="${title}">
  <rect width="640" height="640" fill="${bg}"/>
  <circle cx="320" cy="300" r="${ring}" fill="${accent}22" stroke="${accent}" stroke-width="6"/>
  <text x="320" y="318" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="64" font-weight="700" fill="${accent}">${glyph}</text>
  <text x="320" y="500" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="28" fill="#e4e4e7">${title}</text>
  <text x="320" y="540" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" fill="#67e8f9">${sku} · original in-app art</text>
</svg>
`;
}

const products = [
  ...SUPER_SHOP_CATALOG.map((item) => ({ sku: item.sku, title: item.title, glyph: item.glyph, accent: "#22d3ee" })),
  ...DROPSHIP_CATALOG.map((item) => ({ sku: item.sku, title: item.title, glyph: item.glyph, accent: item.accent })),
];

for (const product of products) {
  for (const view of ["hero", "detail", "pack"]) {
    writeFileSync(new URL(`${product.sku}-${view}.svg`, outDir), svg({ ...product, view }));
  }
}

console.log(`wrote ${products.length * 3} original shop illustrations`);

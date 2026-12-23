import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const taxonomy = readFileSync(new URL("../shared/marketplace-categories.ts", import.meta.url), "utf8");
const page = readFileSync(new URL("../client/src/pages/MegaMarketplace.tsx", import.meta.url), "utf8");

test("marketplace taxonomy includes the requested product families", () => {
  for (const category of ["shoes", "clothing", "bags", "belts", "eyewear", "accessories", "technology"]) {
    assert.ok(taxonomy.includes('id: "' + category + '"'), "missing category " + category);
  }
  for (const subcategory of ["Sneakers", "Shirts", "Pants", "Backpacks", "Sunglasses", "Phones", "Computers"]) {
    assert.ok(taxonomy.includes('"' + subcategory + '"'), "missing " + subcategory);
  }
});

test("catalog UI does not represent categories as live inventory or best sellers", () => {
  assert.match(page, /MARKETPLACE_CATEGORIES\.map/);
  assert.match(page, /No verified listings published/);
  assert.match(page, /not supplier offers, verified inventory, best-seller rankings/);
  // Negative explanatory copy may mention these terms; reject only affirmative UI labels.
  assert.doesNotMatch(page, /(?:>|")\s*best.?seller(?:<|")/i);
  assert.doesNotMatch(page, /\$[0-9]+\.[0-9]{2}|rating: [0-9]/i);
});

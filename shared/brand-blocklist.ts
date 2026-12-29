/**
 * Brand, license, and counterfeit-risk blocklist for dropship imports.
 * Matching is case-insensitive and uses word boundaries so "apple cider"
 * is not blocked while "Apple AirPods" is.
 */

export const BLOCKED_BRAND_TERMS = [
  "nike",
  "adidas",
  "gucci",
  "coach",
  "swissmilitary",
  "swiss military",
  "himi",
  "wantmei",
  "velvet volume",
  "velvet_volume",
  "dreamdeer",
  "miu miu",
  "miumiu",
  "louis vuitton",
  "louisvuitton",
  "lv monogram",
  "chanel",
  "hermes",
  "hermès",
  "prada",
  "rolex",
  "apple",
  "iphone",
  "ipad",
  "airpods",
  "airpod",
  "disney",
  "marvel",
  "pokemon",
  "pokémon",
  "nintendo",
  "nfl",
  "nba",
  "mlb",
  "nhl",
  "ncaa",
  "supreme",
  "off-white",
  "off white",
  "balenciaga",
  "dior",
  "fendi",
  "versace",
  "burberry",
  "cartier",
  "tiffany",
  "ray-ban",
  "rayban",
  "oakley",
  "canada goose",
  "moncler",
  "the north face",
  "northface",
  "under armour",
  "underarmor",
  "lululemon",
  "sony playstation",
  "playstation",
  "xbox",
  "lego",
  "hello kitty",
  "sanrio",
  "star wars",
  "harry potter",
  "barbie",
  "hot wheels",
  "ugg",
  "crocs",
  "yeti cooler",
  "beats by dre",
  "beats headphones",
  "samsung galaxy",
  "google pixel",
  "acne studios",
  "human made",
  "converse",
  "freddy krueger",
  "mercedes",
  "beats",
] as const;

export type BrandBlockMatch = {
  blocked: boolean;
  matches: string[];
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findBlockedBrands(...parts: Array<string | null | undefined>): BrandBlockMatch {
  const haystack = parts.filter(Boolean).join(" \n ").toLowerCase();
  const matches: string[] = [];
  for (const term of BLOCKED_BRAND_TERMS) {
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`, "i");
    if (pattern.test(haystack)) matches.push(term);
  }
  return { blocked: matches.length > 0, matches };
}

export function assertUnbrandedListing(input: {
  title?: string | null;
  description?: string | null;
  brand?: string | null;
  url?: string | null;
}): BrandBlockMatch {
  return findBlockedBrands(input.title, input.description, input.brand, input.url);
}

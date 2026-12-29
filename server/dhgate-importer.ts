import {
  extractDhgateItemCode,
  isDhgateProductPageUrl,
  parseDhgateListingHtml,
  parseDhgateProductApi,
  reviewParsedListing,
  type DhgateParsedListing,
} from "@shared/dhgate-listing";

const ROBOTS_URL = "https://www.dhgate.com/robots.txt";
const API_ROUTER = "https://api.dhgate.com/dop/router";
const TOKEN_URL = "https://secure.dhgate.com/dop/oauth2/access_token";
const USER_AGENT = "Skycoin4444Shop/1.0 (+https://skycoin4444.com; official-api-or-listing-import)";

let robotsCache: { fetchedAt: number; body: string } | null = null;
let lastFetchAt = 0;

export type DhgateCredentialStatus = {
  appKeyConfigured: boolean;
  appSecretConfigured: boolean;
  accessTokenConfigured: boolean;
  refreshTokenConfigured: boolean;
  usernameConfigured: boolean;
  passwordConfigured: boolean;
  readyForApi: boolean;
  missing: string[];
};

export function getDhgateCredentialStatus(): DhgateCredentialStatus {
  const appKeyConfigured = Boolean(process.env.DHGATE_APP_KEY?.trim());
  const appSecretConfigured = Boolean(process.env.DHGATE_APP_SECRET?.trim());
  const accessTokenConfigured = Boolean(process.env.DHGATE_ACCESS_TOKEN?.trim());
  const refreshTokenConfigured = Boolean(process.env.DHGATE_REFRESH_TOKEN?.trim());
  const usernameConfigured = Boolean(process.env.DHGATE_USERNAME?.trim());
  const passwordConfigured = Boolean(process.env.DHGATE_PASSWORD?.trim());
  const missing: string[] = [];
  if (!appKeyConfigured) missing.push("DHGATE_APP_KEY");
  if (!appSecretConfigured) missing.push("DHGATE_APP_SECRET");
  if (!accessTokenConfigured && !(usernameConfigured && passwordConfigured) && !refreshTokenConfigured) {
    missing.push("DHGATE_ACCESS_TOKEN or DHGATE_USERNAME+DHGATE_PASSWORD");
  }
  return {
    appKeyConfigured,
    appSecretConfigured,
    accessTokenConfigured,
    refreshTokenConfigured,
    usernameConfigured,
    passwordConfigured,
    readyForApi: missing.length === 0,
    missing,
  };
}

async function rateLimit() {
  const wait = 1500 - (Date.now() - lastFetchAt);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastFetchAt = Date.now();
}

function pathDisallowed(robots: string, pathname: string) {
  const lines = robots.split(/\r?\n/);
  let inStar = false;
  const disallows: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [key, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (/^user-agent$/i.test(key)) {
      inStar = value === "*";
      continue;
    }
    if (inStar && /^disallow$/i.test(key) && value) disallows.push(value);
  }
  return disallows.some((rule) => {
    if (rule.endsWith("*")) return pathname.startsWith(rule.slice(0, -1));
    if (rule.includes("*")) return false;
    return pathname.startsWith(rule) || (rule.endsWith("?") && pathname.includes("?"));
  });
}

export async function robotsAllow(url: string) {
  const parsed = new URL(url);
  if (!robotsCache || Date.now() - robotsCache.fetchedAt > 6 * 60 * 60 * 1000) {
    await rateLimit();
    const response = await fetch(ROBOTS_URL, { headers: { "User-Agent": USER_AGENT } });
    robotsCache = { fetchedAt: Date.now(), body: response.ok ? await response.text() : "User-Agent: *\nDisallow: /" };
  }
  if (parsed.search) return false;
  return !pathDisallowed(robotsCache.body, parsed.pathname);
}

async function fetchAccessToken(): Promise<string> {
  if (process.env.DHGATE_ACCESS_TOKEN?.trim()) return process.env.DHGATE_ACCESS_TOKEN.trim();
  const clientId = process.env.DHGATE_APP_KEY?.trim();
  const clientSecret = process.env.DHGATE_APP_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error("DHGATE_APP_KEY and DHGATE_APP_SECRET are required");

  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: "basic",
  });
  if (process.env.DHGATE_REFRESH_TOKEN?.trim()) {
    params.set("grant_type", "refresh_token");
    params.set("refresh_token", process.env.DHGATE_REFRESH_TOKEN.trim());
  } else {
    params.set("grant_type", "password");
    params.set("username", process.env.DHGATE_USERNAME?.trim() || "");
    params.set("password", process.env.DHGATE_PASSWORD?.trim() || "");
  }
  await rateLimit();
  const response = await fetch(`${TOKEN_URL}?${params.toString()}`, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`DHgate token request failed (${response.status})`);
  const json = (await response.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("DHgate token response did not include access_token");
  return json.access_token;
}

export async function fetchListingViaApi(sourceUrl: string): Promise<DhgateParsedListing> {
  const itemCode = extractDhgateItemCode(sourceUrl);
  if (!itemCode) throw new Error("Could not read a DHgate item code from that URL");
  const token = await fetchAccessToken();
  const params = new URLSearchParams({
    method: "dh.product.get",
    v: "1.0",
    access_token: token,
    itemcode: itemCode,
  });
  await rateLimit();
  const response = await fetch(`${API_ROUTER}?${params.toString()}`, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`DHgate product API failed (${response.status})`);
  const json = await response.json();
  return parseDhgateProductApi(json, sourceUrl);
}

export async function fetchListingHtml(sourceUrl: string): Promise<DhgateParsedListing> {
  if (!(await robotsAllow(sourceUrl))) {
    throw new Error("robots.txt disallows automated fetching of this DHgate URL");
  }
  await rateLimit();
  const response = await fetch(sourceUrl, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
    redirect: "follow",
  });
  if (response.status === 403 || response.headers.get("cf-mitigated") === "challenge") {
    throw new Error("DHgate blocked automated fetching with a bot challenge");
  }
  if (!response.ok) throw new Error(`DHgate listing fetch failed (${response.status})`);
  const html = await response.text();
  if (/challenge-platform|cf-mitigated|Just a moment/i.test(html)) {
    throw new Error("DHgate blocked automated fetching with a bot challenge");
  }
  return parseDhgateListingHtml(html, sourceUrl);
}

export async function previewDhgateImport(sourceUrl: string) {
  if (!isDhgateProductPageUrl(sourceUrl)) {
    return {
      ok: false as const,
      blocked: false,
      needsCredentials: false,
      needsManualUpload: true,
      message: "Paste a DHgate product page URL such as https://www.dhgate.com/product/example/123456789.html",
      credentials: getDhgateCredentialStatus(),
    };
  }

  const credentials = getDhgateCredentialStatus();
  const errors: string[] = [];
  let listing: DhgateParsedListing | null = null;
  let method: "api" | "html" | null = null;

  if (credentials.readyForApi) {
    try {
      listing = await fetchListingViaApi(sourceUrl);
      method = "api";
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "API import failed");
    }
  }

  if (!listing) {
    try {
      listing = await fetchListingHtml(sourceUrl);
      method = "html";
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Listing fetch failed");
    }
  }

  if (!listing) {
    return {
      ok: false as const,
      blocked: true,
      needsCredentials: !credentials.readyForApi,
      needsManualUpload: true,
      message: errors.join(" · ") || "DHgate import is unavailable",
      credentials,
    };
  }

  const review = reviewParsedListing(listing);
  return {
    ok: review.ok,
    blocked: review.brand.blocked,
    needsCredentials: false,
    needsManualUpload: listing.imageUrls.length === 0,
    message: review.ok ? "Preview ready. Admin review is required before publishing." : review.errors.join(" "),
    method,
    listing,
    review,
    credentials,
  };
}

export const SUPER_SHOP_CATEGORIES = [
  { id: "all", label: "All listings" },
  { id: "security-hardware", label: "Security hardware" },
  { id: "privacy-gear", label: "Privacy gear" },
  { id: "field-manuals", label: "Field manuals" },
  { id: "digital-editions", label: "Digital editions" },
  { id: "encrypted-tools", label: "Encrypted tools" },
  { id: "theme-packs", label: "Theme packs" },
  { id: "open-source-bounties", label: "Open-source bounties" },
  { id: "charity-bundles", label: "Charity bundles" },
] as const;

export type SuperShopCategoryId = (typeof SUPER_SHOP_CATEGORIES)[number]["id"];
export type SuperShopSort = "featured" | "price_asc" | "price_desc" | "trust" | "charity";

export type SuperShopProduct = {
  sku: string;
  title: string;
  description: string;
  category: Exclude<SuperShopCategoryId, "all">;
  priceCents: number;
  currency: "USD";
  vendorName: string;
  vendorFingerprint: string;
  pgpVerified: boolean;
  escrowRating: number;
  trustScore: number;
  charityCauseId: string | null;
  charityAllocationBps: number;
  glyph: string;
  tags: string[];
  stock: number;
  featured: boolean;
};

export const SUPER_SHOP_CATALOG: SuperShopProduct[] = [
  {
    sku: "SS-FIDO2-OBSIDIAN",
    title: "Obsidian FIDO2 Security Key",
    description: "Hardware security key for phishing-resistant login. USB-C + NFC, resident keys, and open FIDO2/WebAuthn support.",
    category: "security-hardware",
    priceCents: 4900,
    currency: "USD",
    vendorName: "Nightwatch Hardware",
    vendorFingerprint: "A1C4 90FE 22B8 71D0 44AA 19C3 88E1 0F62 7B55 9D21",
    pgpVerified: true,
    escrowRating: 4.9,
    trustScore: 98,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "KEY",
    tags: ["fido2", "hardware", "pgp"],
    stock: 42,
    featured: true,
  },
  {
    sku: "SS-PGP-SMARTCARD",
    title: "CipherKey PGP Smartcard",
    description: "OpenPGP smartcard for signing and decryption. Private keys stay on-card; includes a printed backup ceremony checklist.",
    category: "security-hardware",
    priceCents: 6400,
    currency: "USD",
    vendorName: "Nightwatch Hardware",
    vendorFingerprint: "A1C4 90FE 22B8 71D0 44AA 19C3 88E1 0F62 7B55 9D21",
    pgpVerified: true,
    escrowRating: 4.8,
    trustScore: 97,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "PGP",
    tags: ["openpgp", "smartcard"],
    stock: 28,
    featured: true,
  },
  {
    sku: "SS-FARADAY-PHONE",
    title: "Faraday Phone Sleeve",
    description: "Signal-blocking pouch for phones during travel or sensitive meetings. Independently tested attenuation notes included.",
    category: "privacy-gear",
    priceCents: 2800,
    currency: "USD",
    vendorName: "Quiet Field Supply",
    vendorFingerprint: "B77E 11A0 54C2 90DF 3E18 6A44 C901 2B77 5D30 8E16",
    pgpVerified: true,
    escrowRating: 4.7,
    trustScore: 94,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "RF",
    tags: ["faraday", "privacy"],
    stock: 80,
    featured: false,
  },
  {
    sku: "SS-FARADAY-LAPTOP",
    title: "Faraday Laptop Sleeve",
    description: "Padded Faraday sleeve sized for 13–16 inch laptops. Blocks cellular, Wi-Fi, Bluetooth, and RFID while sealed.",
    category: "privacy-gear",
    priceCents: 7200,
    currency: "USD",
    vendorName: "Quiet Field Supply",
    vendorFingerprint: "B77E 11A0 54C2 90DF 3E18 6A44 C901 2B77 5D30 8E16",
    pgpVerified: true,
    escrowRating: 4.6,
    trustScore: 93,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "RF",
    tags: ["faraday", "laptop"],
    stock: 36,
    featured: false,
  },
  {
    sku: "SS-MANUAL-HARDENING",
    title: "DevOps Hardening Field Manual",
    description: "Creator digital manual covering host hardening, secret handling, backup drills, and incident notes for small teams.",
    category: "field-manuals",
    priceCents: 2400,
    currency: "USD",
    vendorName: "Terminal Saints Press",
    vendorFingerprint: "C0DE 44A1 19B2 77E8 01FA 6C33 90D4 2E11 8B70 5A09",
    pgpVerified: true,
    escrowRating: 4.9,
    trustScore: 96,
    charityCauseId: "education",
    charityAllocationBps: 1000,
    glyph: "DOC",
    tags: ["devops", "manual"],
    stock: 999,
    featured: true,
  },
  {
    sku: "SS-MANUAL-INCIDENT",
    title: "Cybersecurity Incident Playbook",
    description: "Lawful incident-response playbook for defenders: detection notes, evidence handling, and recovery checklists.",
    category: "field-manuals",
    priceCents: 2600,
    currency: "USD",
    vendorName: "Terminal Saints Press",
    vendorFingerprint: "C0DE 44A1 19B2 77E8 01FA 6C33 90D4 2E11 8B70 5A09",
    pgpVerified: true,
    escrowRating: 4.8,
    trustScore: 95,
    charityCauseId: "education",
    charityAllocationBps: 1000,
    glyph: "DOC",
    tags: ["defense", "playbook"],
    stock: 999,
    featured: false,
  },
  {
    sku: "SS-BOOK-NIGHT-PROTOCOL",
    title: "Night Protocol — Indie Digital Edition",
    description: "Cyber-noir novel by an independent author. DRM-free EPUB + annotated creator notes.",
    category: "digital-editions",
    priceCents: 1200,
    currency: "USD",
    vendorName: "Obsidian Ink",
    vendorFingerprint: "D19A 70C3 44E2 18B0 6F55 91AA 03C8 7D24 E610 2B99",
    pgpVerified: true,
    escrowRating: 4.7,
    trustScore: 92,
    charityCauseId: "education",
    charityAllocationBps: 1500,
    glyph: "EPUB",
    tags: ["fiction", "indie"],
    stock: 999,
    featured: false,
  },
  {
    sku: "SS-BOOK-TERMINAL-SAINTS",
    title: "Terminal Saints — Indie Digital Edition",
    description: "Short-story collection about builders, privacy, and mutual aid. DRM-free digital edition.",
    category: "digital-editions",
    priceCents: 1100,
    currency: "USD",
    vendorName: "Obsidian Ink",
    vendorFingerprint: "D19A 70C3 44E2 18B0 6F55 91AA 03C8 7D24 E610 2B99",
    pgpVerified: true,
    escrowRating: 4.6,
    trustScore: 91,
    charityCauseId: "education",
    charityAllocationBps: 1500,
    glyph: "EPUB",
    tags: ["fiction", "indie"],
    stock: 999,
    featured: false,
  },
  {
    sku: "SS-BACKUP-TOOLKIT",
    title: "Encrypted Backup Toolkit",
    description: "Offline backup toolkit with documented restore drills, checksum worksheets, and encrypted archive recipes.",
    category: "encrypted-tools",
    priceCents: 3500,
    currency: "USD",
    vendorName: "Vaultwright",
    vendorFingerprint: "E441 0B29 77C1 A803 5D16 92FE 30A7 18C4 6B55 9D02",
    pgpVerified: true,
    escrowRating: 4.8,
    trustScore: 96,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "BAK",
    tags: ["backup", "encryption"],
    stock: 120,
    featured: true,
  },
  {
    sku: "SS-OFFLINE-VAULT",
    title: "Offline Vault USB Kit",
    description: "Two encrypted USB drives, paper recovery worksheet, and a lawful chain-of-custody card for personal archives.",
    category: "encrypted-tools",
    priceCents: 5800,
    currency: "USD",
    vendorName: "Vaultwright",
    vendorFingerprint: "E441 0B29 77C1 A803 5D16 92FE 30A7 18C4 6B55 9D02",
    pgpVerified: true,
    escrowRating: 4.7,
    trustScore: 94,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "USB",
    tags: ["offline", "archive"],
    stock: 54,
    featured: false,
  },
  {
    sku: "SS-THEME-TERMINAL",
    title: "Cyber-Noir Terminal Theme Pack",
    description: "Monospace UI theme pack for terminals and dashboards: obsidian surfaces, cyan prompts, and amber alerts.",
    category: "theme-packs",
    priceCents: 1800,
    currency: "USD",
    vendorName: "HUD Atelier",
    vendorFingerprint: "F002 91C8 33D7 4A16 B80E 27F1 65C9 0D44 8A13 7E50",
    pgpVerified: true,
    escrowRating: 4.5,
    trustScore: 90,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "UI",
    tags: ["theme", "terminal"],
    stock: 999,
    featured: false,
  },
  {
    sku: "SS-THEME-EMERALD-HUD",
    title: "Emerald HUD UI Pack",
    description: "Creator UI kit with emerald status chips, escrow badges, and accessible contrast tokens.",
    category: "theme-packs",
    priceCents: 1600,
    currency: "USD",
    vendorName: "HUD Atelier",
    vendorFingerprint: "F002 91C8 33D7 4A16 B80E 27F1 65C9 0D44 8A13 7E50",
    pgpVerified: true,
    escrowRating: 4.5,
    trustScore: 90,
    charityCauseId: null,
    charityAllocationBps: 0,
    glyph: "HUD",
    tags: ["theme", "hud"],
    stock: 999,
    featured: false,
  },
  {
    sku: "SS-BOUNTY-PGP-UX",
    title: "Open-Source Bounty: PGP UX",
    description: "Fund an open-source bounty for clearer PGP challenge signing flows. Deliverables stay public under an OSI license.",
    category: "open-source-bounties",
    priceCents: 5000,
    currency: "USD",
    vendorName: "Public Goods Desk",
    vendorFingerprint: "0A11 44C0 78E2 19B5 6D03 F821 90AA 3C17 5E64 2B88",
    pgpVerified: true,
    escrowRating: 5.0,
    trustScore: 99,
    charityCauseId: "education",
    charityAllocationBps: 2000,
    glyph: "OSS",
    tags: ["bounty", "pgp"],
    stock: 25,
    featured: true,
  },
  {
    sku: "SS-BOUNTY-CHARITY-LEDGER",
    title: "Open-Source Bounty: Charity Ledger",
    description: "Public bounty for transparent charity impact reporting. Code and reports remain open for community audit.",
    category: "open-source-bounties",
    priceCents: 5000,
    currency: "USD",
    vendorName: "Public Goods Desk",
    vendorFingerprint: "0A11 44C0 78E2 19B5 6D03 F821 90AA 3C17 5E64 2B88",
    pgpVerified: true,
    escrowRating: 5.0,
    trustScore: 99,
    charityCauseId: "community",
    charityAllocationBps: 2500,
    glyph: "OSS",
    tags: ["bounty", "charity"],
    stock: 25,
    featured: false,
  },
  {
    sku: "SS-CHARITY-WATER",
    title: "Charity Impact Bundle: Clean Water",
    description: "Supporter bundle. 40% of sandbox proceeds allocate Charity Impact Points to the Clean Water cause. Not a live disbursement.",
    category: "charity-bundles",
    priceCents: 3000,
    currency: "USD",
    vendorName: "Impact Desk",
    vendorFingerprint: "1B22 55D1 89F3 20C6 7E14 0932 A1BB 4D28 6F75 3C99",
    pgpVerified: true,
    escrowRating: 4.9,
    trustScore: 97,
    charityCauseId: "clean-water",
    charityAllocationBps: 4000,
    glyph: "H2O",
    tags: ["charity", "water"],
    stock: 200,
    featured: true,
  },
  {
    sku: "SS-CHARITY-EDU",
    title: "Charity Impact Bundle: Education",
    description: "Supporter bundle. 40% of sandbox proceeds allocate Charity Impact Points to Education access. Staging metrics only until audited.",
    category: "charity-bundles",
    priceCents: 3000,
    currency: "USD",
    vendorName: "Impact Desk",
    vendorFingerprint: "1B22 55D1 89F3 20C6 7E14 0932 A1BB 4D28 6F75 3C99",
    pgpVerified: true,
    escrowRating: 4.9,
    trustScore: 97,
    charityCauseId: "education",
    charityAllocationBps: 4000,
    glyph: "EDU",
    tags: ["charity", "education"],
    stock: 200,
    featured: true,
  },
];

const BLOCKED_TERMS = [
  "weapon", "explosive", "stolen", "counterfeit", "malware", "ransomware",
  "exploit kit", "carding", "fake id", "narcotic", "fentanyl",
];

export function isLawfulCatalogItem(product: SuperShopProduct): boolean {
  const haystack = `${product.title} ${product.description} ${product.tags.join(" ")}`.toLowerCase();
  return BLOCKED_TERMS.every((term) => !haystack.includes(term));
}

export function filterSuperShopCatalog(
  products: SuperShopProduct[],
  options: { query?: string; category?: string; sort?: SuperShopSort } = {},
): SuperShopProduct[] {
  const query = options.query?.trim().toLowerCase() ?? "";
  const category = options.category && options.category !== "all" ? options.category : null;
  const filtered = products.filter((product) => {
    if (!isLawfulCatalogItem(product)) return false;
    if (category && product.category !== category) return false;
    if (!query) return true;
    const blob = `${product.title} ${product.description} ${product.vendorName} ${product.sku} ${product.tags.join(" ")}`.toLowerCase();
    return blob.includes(query);
  });

  const sort = options.sort ?? "featured";
  return [...filtered].sort((a, b) => {
    if (sort === "price_asc") return a.priceCents - b.priceCents;
    if (sort === "price_desc") return b.priceCents - a.priceCents;
    if (sort === "trust") return b.trustScore - a.trustScore;
    if (sort === "charity") return b.charityAllocationBps - a.charityAllocationBps;
    return Number(b.featured) - Number(a.featured) || b.trustScore - a.trustScore;
  });
}

export function charityPointsForProduct(product: SuperShopProduct, quantity: number): number {
  if (!product.charityCauseId || product.charityAllocationBps <= 0) return 0;
  return Math.round((product.priceCents * quantity * product.charityAllocationBps) / 10000 / 10);
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

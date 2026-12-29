import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { catalogRoutesFromAppSource, crawlPassRate } from "@shared/route-catalog";
import { getDb } from "./db";
import { sql } from "drizzle-orm";
import { listScorecardNotes } from "./ecosystem-store";

export type ScorecardCategory = {
  id: string;
  score: number | null;
  evidence: string[];
  notes: string;
};

function clampScore(value: number) {
  return Math.max(1, Math.min(10, Math.round(value)));
}

function countTests(root: string) {
  let count = 0;
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "dist") continue;
        walk(path);
      } else if (/\.(test|spec)\.(ts|tsx|mjs|js)$/.test(entry.name)) {
        count += 1;
      }
    }
  };
  walk(join(root, "server"));
  walk(join(root, "client"));
  walk(join(root, "scripts"));
  walk(join(root, "shared"));
  return count;
}

export async function buildScorecard() {
  const root = process.cwd();
  const notes = await listScorecardNotes();
  const appPath = join(root, "client/src/App.tsx");
  const appSource = existsSync(appPath) ? readFileSync(appPath, "utf8") : "";
  const routes = catalogRoutesFromAppSource(appSource);
  const crawl = crawlPassRate(routes, (path) => appSource.includes(`path="${path}"`));
  const testCount = countTests(root);

  let dbStatus = "unavailable";
  let dbLatencyMs: number | null = null;
  try {
    const db = await getDb();
    if (db) {
      const t0 = Date.now();
      await db.execute(sql`SELECT 1`);
      dbLatencyMs = Date.now() - t0;
      dbStatus = "healthy";
    }
  } catch {
    dbStatus = "degraded";
  }

  const sentryConfigured = Boolean(process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN);
  const backupScripts = existsSync(join(root, "scripts/db-backup-restore-drill.sh"));
  const privacyExists = appSource.includes('path="/privacy"');
  const termsExists = appSource.includes('path="/terms"');
  const twoFaExists = appSource.includes('path="/2fa"');
  const homeHasSignup = existsSync(join(root, "client/src/pages/Home.tsx"))
    && readFileSync(join(root, "client/src/pages/Home.tsx"), "utf8").includes("Sign Up");
  const navHasHubs = existsSync(join(root, "client/src/lib/navRegistry.ts"))
    && readFileSync(join(root, "client/src/lib/navRegistry.ts"), "utf8").includes("hubNavItems");
  const lowPower = existsSync(join(root, "client/src/components/LowPowerToggle.tsx"));
  const commission = existsSync(join(root, "shared/commission.ts"));

  const lighthouseNote = existsSync(join(root, "scripts/bundle-budget.mjs"))
    ? "Bundle-size budget script is present. A Lighthouse run is not stored on this host, so no Lighthouse number is published."
    : "No Lighthouse report is stored on this host.";

  const categories: ScorecardCategory[] = [
    {
      id: "designUx",
      score: clampScore((homeHasSignup ? 4 : 1) + (navHasHubs ? 4 : 1) + 1),
      evidence: [
        homeHasSignup ? "Homepage includes a Sign Up call to action." : "Homepage Sign Up call to action was not found.",
        navHasHubs ? "Unified hub navigation is wired." : "Unified hub navigation was not found.",
      ],
      notes: notes.designUx ?? "",
    },
    {
      id: "functionality",
      score: crawl.total ? clampScore(crawl.rate * 10) : null,
      evidence: [
        `Route crawl: ${crawl.passed}/${crawl.total} catalogued paths resolve in App.tsx.`,
        `Automated test files counted: ${testCount}.`,
      ],
      notes: notes.functionality ?? "",
    },
    {
      id: "security",
      score: clampScore((privacyExists ? 3 : 1) + (termsExists ? 3 : 1) + (twoFaExists ? 3 : 1)),
      evidence: [
        privacyExists ? "/privacy is routed." : "/privacy is missing.",
        termsExists ? "/terms is routed." : "/terms is missing.",
        twoFaExists ? "/2fa is routed." : "/2fa is missing.",
        sentryConfigured ? "Sentry DSN is configured on this host." : "Sentry DSN is not configured, so no error-rate metric is published.",
      ],
      notes: notes.security ?? "",
    },
    {
      id: "mobile",
      score: lowPower ? 7 : 4,
      evidence: [
        lowPower ? "Low-power mode toggle is present." : "Low-power mode toggle is missing.",
        lighthouseNote,
      ],
      notes: notes.mobile ?? "",
    },
    {
      id: "database",
      score: dbStatus === "healthy" ? 8 : dbStatus === "degraded" ? 3 : null,
      evidence: [
        `Database probe: ${dbStatus}${dbLatencyMs != null ? ` (${dbLatencyMs} ms)` : ""}.`,
        backupScripts ? "Backup drill script is present." : "Backup drill script is missing.",
        "Last successful backup timestamp is unpublished unless an operator records it in notes.",
      ],
      notes: notes.database ?? "",
    },
    {
      id: "commercial",
      score: commission ? 6 : 3,
      evidence: [
        commission ? "44/56 commission calculator is present. Payouts are not automated." : "Commission calculator is missing.",
        "Customer shop prices are not changed by the calculator.",
      ],
      notes: notes.commercial ?? "",
    },
    {
      id: "investor",
      score: privacyExists && termsExists && homeHasSignup ? 6 : 3,
      evidence: [
        "Scorecard uses automated checks and admin notes only.",
        "No invented user counts, testimonials, or revenue figures are published here.",
      ],
      notes: notes.investor ?? "",
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    crawl,
    testCount,
    categories,
  };
}

#!/usr/bin/env node
/**
 * Reproducible LOC audit for tracked repository files.
 * Counts authored source, tests, docs, and configuration separately.
 * Excludes dependency trees, lockfiles, binaries, generated bundles, vendored code,
 * and minified assets from authored totals. No external packages required.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, lstatSync } from "node:fs";
import { extname, basename } from "node:path";

const CODE_EXTENSIONS = new Set([
  ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts",
  ".py", ".go", ".rs", ".java", ".kt", ".kts", ".rb", ".php",
  ".cs", ".cpp", ".c", ".h", ".hpp", ".swift", ".scala", ".vue",
  ".svelte", ".sql", ".sh", ".bash", ".ps1", ".css", ".scss", ".less",
  ".html", ".graphql", ".gql", ".prisma",
]);
const DOC_EXTENSIONS = new Set([".md", ".mdx", ".rst", ".txt", ".adoc"]);
const CONFIG_EXTENSIONS = new Set([
  ".json", ".jsonc", ".yaml", ".yml", ".toml", ".ini", ".conf",
  ".xml", ".env.example", ".gitignore", ".editorconfig",
]);
const EXCLUDED_NAMES = new Set([
  "package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb",
  "composer.lock", "cargo.lock", "gemfile.lock", "poetry.lock",
]);
const EXCLUDED_DIRS = new Set([
  "node_modules", "vendor", "dist", "build", "coverage", ".next",
  ".turbo", ".output", "playwright-report", "test-results",
]);

export function buildCountingPolicy() {
  return {
    policyVersion: 2,
    trackedFilesOnly: true,
    lineDefinition: "split on CRLF, LF, or CR; discard one terminal empty split; blank means trim().length === 0",
    textEncoding: "UTF-8",
    binaryDetection: "NUL byte",
    codeExtensions: [...CODE_EXTENSIONS].sort(),
    documentationExtensions: [...DOC_EXTENSIONS].sort(),
    configurationExtensions: [...CONFIG_EXTENSIONS].sort(),
    excludedNames: [...EXCLUDED_NAMES].sort(),
    excludedDirectories: [...EXCLUDED_DIRS].sort(),
    exclusions: [
      "generated and __generated__ directories",
      "minified JavaScript and CSS",
      "source maps",
      "known binary and media extensions",
      "dependency lockfiles",
    ],
  };
}

export function fingerprintCountingPolicy(policy = buildCountingPolicy()) {
  return createHash("sha256").update(JSON.stringify(policy)).digest("hex");
}

export function classifyFile(path) {
  const parts = path.split("/");
  const name = basename(path);
  const lower = path.toLowerCase();
  if (EXCLUDED_DIRS.has(parts.some((part) => EXCLUDED_DIRS.has(part)) ? parts.find((part) => EXCLUDED_DIRS.has(part)) : "")) return "excluded-generated";
  if (EXCLUDED_NAMES.has(name.toLowerCase()) || /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/.test(lower)) return "excluded-metadata";
  if (/\.(min\.(js|css)|map)$/.test(lower) || /(^|\/)(generated|__generated__)\//.test(lower)) return "excluded-generated";
  if (/\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|otf|mp[34]|sqlite|db|wasm)$/i.test(name)) return "excluded-binary";
  if (/(^|\/)(__tests__|tests?|e2e)\//.test(path) || /\.(test|spec)\.[^.]+$/i.test(name)) return "tests";
  const ext = extname(name).toLowerCase();
  if (CODE_EXTENSIONS.has(ext)) return "source";
  if (DOC_EXTENSIONS.has(ext)) return "documentation";
  if (CONFIG_EXTENSIONS.has(ext) || name.startsWith(".") || name === "Dockerfile" || name === "Makefile") return "configuration";
  return "other";
}

export function classifyLanguage(path) {
  const name = basename(path);
  const ext = extname(name).toLowerCase();
  const exact = {
    Dockerfile: "Dockerfile",
    Makefile: "Makefile",
    ".gitignore": "Git ignore",
    ".editorconfig": "EditorConfig",
  };
  if (exact[name]) return exact[name];
  const languages = {
    ".js": "JavaScript", ".jsx": "JavaScript JSX", ".mjs": "JavaScript",
    ".cjs": "JavaScript", ".ts": "TypeScript", ".tsx": "TypeScript JSX",
    ".mts": "TypeScript", ".cts": "TypeScript", ".py": "Python",
    ".go": "Go", ".rs": "Rust", ".java": "Java", ".kt": "Kotlin",
    ".kts": "Kotlin", ".rb": "Ruby", ".php": "PHP", ".cs": "C#",
    ".cpp": "C++", ".c": "C", ".h": "C/C++ header", ".hpp": "C++ header",
    ".swift": "Swift", ".scala": "Scala", ".vue": "Vue", ".svelte": "Svelte",
    ".sql": "SQL", ".sh": "Shell", ".bash": "Shell", ".ps1": "PowerShell",
    ".css": "CSS", ".scss": "SCSS", ".less": "Less", ".html": "HTML",
    ".graphql": "GraphQL", ".gql": "GraphQL", ".prisma": "Prisma",
    ".md": "Markdown", ".mdx": "MDX", ".rst": "reStructuredText",
    ".txt": "Plain text", ".adoc": "AsciiDoc", ".json": "JSON",
    ".jsonc": "JSONC", ".yaml": "YAML", ".yml": "YAML", ".toml": "TOML",
    ".ini": "INI", ".conf": "Configuration", ".xml": "XML",
  };
  if (languages[ext]) return languages[ext];
  if (name.startsWith(".env.")) return "Environment example";
  if (name === ".env") return "Environment file";
  return "Other";
}

export function countText(text) {
  if (text.length === 0) return { physicalLines: 0, nonblankLines: 0, blankLines: 0 };
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.at(-1) === "") lines.pop();
  const nonblankLines = lines.filter((line) => line.trim().length > 0).length;
  return {
    physicalLines: lines.length,
    nonblankLines,
    blankLines: lines.length - nonblankLines,
  };
}

export function calculateLineRatios(counts) {
  const physicalLines = counts.physicalLines ?? 0;
  return {
    ...counts,
    blankLineRatio: physicalLines === 0 ? 0 : Number(((counts.blankLines / physicalLines)).toFixed(4)),
    nonblankLineRatio: physicalLines === 0 ? 0 : Number(((counts.nonblankLines / physicalLines)).toFixed(4)),
  };
}

export function reconcileReport(report) {
  const dimensions = ["files", "physicalLines", "nonblankLines", "blankLines"];
  const sumRows = (rows) => Object.values(rows).reduce((sum, row) => {
    for (const key of dimensions) sum[key] += row[key] ?? 0;
    return sum;
  }, Object.fromEntries(dimensions.map((key) => [key, 0])));
  const matches = (left, right) => dimensions.every((key) => left[key] === right[key]);
  const categoryTotals = sumRows(report.categories);
  const languageTotals = sumRows(report.languages);
  const mismatches = [];
  if (!matches(categoryTotals, report.total)) mismatches.push("category totals do not match overall totals");
  if (!matches(languageTotals, report.total)) mismatches.push("language totals do not match overall totals");
  if (!matches(categoryTotals, languageTotals)) mismatches.push("category totals do not match language totals");
  return {
    consistent: mismatches.length === 0,
    dimensions,
    mismatches,
  };
}

export function validateReportSchema(report) {
  const errors = [];
  const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
  const checkCountRow = (row, label) => {
    if (!isRecord(row)) {
      errors.push(label + " must be an object");
      return;
    }
    for (const key of ["files", "physicalLines", "nonblankLines", "blankLines"]) {
      if (!isCount(row[key])) errors.push(label + "." + key + " must be a nonnegative safe integer");
    }
    for (const key of ["blankLineRatio", "nonblankLineRatio"]) {
      if (typeof row[key] !== "number" || !Number.isFinite(row[key]) || row[key] < 0 || row[key] > 1) {
        errors.push(label + "." + key + " must be a finite number from 0 to 1");
      }
    }
    if (isCount(row.physicalLines) && isCount(row.nonblankLines) && isCount(row.blankLines)
      && row.nonblankLines + row.blankLines !== row.physicalLines) {
      errors.push(label + " line counts do not add up");
    }
  };

  if (!isRecord(report)) return { valid: false, errors: ["report must be an object"] };
  if (report.schemaVersion !== 3) errors.push("schemaVersion must equal 3");
  if (typeof report.countingPolicyFingerprint !== "string" || !/^[a-f0-9]{64}$/.test(report.countingPolicyFingerprint)) errors.push("countingPolicyFingerprint must be a lowercase SHA-256 hex digest");
  if (typeof report.countingMethod !== "string" || !report.countingMethod) errors.push("countingMethod must be a nonempty string");
  if (!isCount(report.filesCounted)) errors.push("filesCounted must be a nonnegative safe integer");
  if (!isRecord(report.categories)) errors.push("categories must be an object");
  else for (const [key, row] of Object.entries(report.categories)) checkCountRow(row, "categories." + key);
  if (!isRecord(report.languages)) errors.push("languages must be an object");
  else {
    for (const [key, row] of Object.entries(report.languages)) {
      checkCountRow(row, "languages." + key);
      if (isRecord(row) && !isRecord(row.categories)) errors.push("languages." + key + ".categories must be an object");
    }
  }
  checkCountRow(report.total, "total");
  if (!isRecord(report.files)) errors.push("files must be an object keyed by repository path");
  else for (const [path, row] of Object.entries(report.files)) {
    if (!path || path.startsWith("/") || path.split("/").includes("..")) errors.push("files contains an unsafe repository path");
    if (!isRecord(row) || typeof row.category !== "string" || typeof row.language !== "string") errors.push("files." + path + " must include category and language");
    else checkCountRow(row, "files." + path);
  }
  if (isCount(report.filesCounted) && isRecord(report.total) && isCount(report.total.files)
    && report.filesCounted !== report.total.files) errors.push("filesCounted must equal total.files");
  if (!isRecord(report.skipped)) errors.push("skipped must be an object");
  else for (const key of ["excluded-generated", "excluded-metadata", "excluded-binary", "unreadable"]) {
    if (!isCount(report.skipped[key])) errors.push("skipped." + key + " must be a nonnegative safe integer");
  }
  if (!isRecord(report.reconciliation) || typeof report.reconciliation.consistent !== "boolean"
    || !Array.isArray(report.reconciliation.mismatches)) {
    errors.push("reconciliation must include a boolean consistent field and mismatches array");
  }
  return { valid: errors.length === 0, errors };
}

export function checkBaselineCompatibility(current, baseline) {
  const reasons = [];
  const currentValidation = validateReportSchema(current);
  const baselineValidation = validateReportSchema(baseline);
  if (!currentValidation.valid) reasons.push("current report schema is invalid");
  if (!baselineValidation.valid) reasons.push("baseline report schema is invalid");
  if (current?.schemaVersion !== baseline?.schemaVersion) reasons.push("schema versions differ");
  if (current?.countingPolicyFingerprint !== baseline?.countingPolicyFingerprint) {
    reasons.push("counting policy fingerprints differ");
  }
  return {
    compatible: reasons.length === 0,
    reasons,
    currentCommit: typeof current?.commit === "string" ? current.commit : null,
    baselineCommit: typeof baseline?.commit === "string" ? baseline.commit : null,
  };
}

export function buildFileAttribution(currentFiles, baselineFiles) {
  const current = currentFiles ?? {};
  const baseline = baselineFiles ?? {};
  const paths = [...new Set([...Object.keys(current), ...Object.keys(baseline)])].sort();
  const added = [];
  const removed = [];
  const changed = [];
  for (const path of paths) {
    if (!Object.hasOwn(baseline, path)) added.push({ path, current: current[path] });
    else if (!Object.hasOwn(current, path)) removed.push({ path, baseline: baseline[path] });
    else {
      const before = baseline[path];
      const after = current[path];
      if (before.category !== after.category || before.language !== after.language
        || ["files", "physicalLines", "nonblankLines", "blankLines"].some((key) => before[key] !== after[key])) {
        changed.push({
          path,
          categoryChanged: before.category !== after.category,
          languageChanged: before.language !== after.language,
          delta: Object.fromEntries(["files", "physicalLines", "nonblankLines", "blankLines"]
            .map((key) => [key, after[key] - before[key]])),
        });
      }
    }
  }
  return { added, removed, changed };
}

export function buildLocDelta(current, baseline) {
  const compatibility = checkBaselineCompatibility(current, baseline);
  if (!compatibility.compatible) {
    return { comparable: false, compatibility, delta: null };
  }
  const dimensions = ["files", "physicalLines", "nonblankLines", "blankLines"];
  const subtract = (newer, older) => Object.fromEntries(
    dimensions.map((key) => [key, newer[key] - older[key]])
  );
  const categoryNames = [...new Set([
    ...Object.keys(current.categories),
    ...Object.keys(baseline.categories),
  ])].sort();
  const categories = Object.fromEntries(categoryNames.map((name) => [
    name,
    subtract(current.categories[name] ?? Object.fromEntries(dimensions.map((key) => [key, 0])),
      baseline.categories[name] ?? Object.fromEntries(dimensions.map((key) => [key, 0]))),
  ]));
  return {
    comparable: true,
    compatibility,
    delta: {
      dimensions,
      total: subtract(current.total, baseline.total),
      categories,
      files: buildFileAttribution(current.files, baseline.files),
      commits: {
        current: compatibility.currentCommit,
        baseline: compatibility.baselineCommit,
      },
    },
  };
}


/**
 * Build a read-only historical trend from explicitly supplied audit reports.
 * Every report must carry an ISO timestamp and commit; no baseline is created,
 * persisted, or overwritten by this helper.
 */
export function buildLocTrend(reports) {
  if (!Array.isArray(reports) || reports.length === 0) {
    return { valid: false, errors: ["reports must be a nonempty array"], snapshots: [] };
  }
  const errors = [];
  const normalized = reports.map((report, index) => {
    const validation = validateReportSchema(report);
    if (!validation.valid) errors.push(`reports[${index}] schema is invalid`);
    if (typeof report?.generatedAt !== "string" || !Number.isFinite(Date.parse(report.generatedAt))) {
      errors.push(`reports[${index}].generatedAt must be a valid timestamp`);
    }
    if (typeof report?.commit !== "string" || !report.commit.trim()) {
      errors.push(`reports[${index}].commit must be a nonempty commit identifier`);
    }
    return { report, index };
  });
  if (errors.length) return { valid: false, errors, snapshots: [] };

  const reference = normalized[0].report;
  for (const { report, index } of normalized.slice(1)) {
    const compatibility = checkBaselineCompatibility(report, reference);
    if (!compatibility.compatible) {
      errors.push(`reports[${index}] is incompatible: ${compatibility.reasons.join(", ")}`);
    }
  }
  if (errors.length) return { valid: false, errors, snapshots: [] };

  const snapshots = normalized.map(({ report }) => ({
    generatedAt: new Date(report.generatedAt).toISOString(),
    commit: report.commit,
    countingPolicyFingerprint: report.countingPolicyFingerprint,
    total: Object.fromEntries(["files", "physicalLines", "nonblankLines", "blankLines"]
      .map((key) => [key, report.total[key]])),
    categories: Object.fromEntries(Object.entries(report.categories).sort(([a], [b]) => a.localeCompare(b))
      .map(([name, row]) => [name, Object.fromEntries(["files", "physicalLines", "nonblankLines", "blankLines"]
        .map((key) => [key, row[key]]))])),
  })).sort((a, b) => a.generatedAt.localeCompare(b.generatedAt) || a.commit.localeCompare(b.commit));

  return {
    valid: true,
    errors: [],
    schemaVersion: 1,
    countingPolicyFingerprint: reference.countingPolicyFingerprint,
    snapshots,
  };
}

export function buildReport(paths, readFile = (path) => readFileSync(path, "utf8")) {
  const categories = {};
  const languages = {};
  const files = {};
  const skipped = { "excluded-generated": 0, "excluded-metadata": 0, "excluded-binary": 0, unreadable: 0 };
  let filesCounted = 0;
  for (const path of paths) {
    const category = classifyFile(path);
    if (category.startsWith("excluded-")) {
      skipped[category] += 1;
      continue;
    }
    try {
      const stat = lstatSync(path);
      if (!stat.isFile() || stat.isSymbolicLink()) {
        skipped.unreadable += 1;
        continue;
      }
      const content = readFile(path);
      if (typeof content !== "string" || content.includes("\0")) {
        skipped["excluded-binary"] += 1;
        continue;
      }
      const counts = countText(content);
      const language = classifyLanguage(path);
      files[path] = { category, language, ...calculateLineRatios({ files: 1, ...counts }) };
      languages[language] ??= { files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0, categories: {} };
      const languageRow = languages[language];
      languageRow.files += 1;
      languageRow.physicalLines += counts.physicalLines;
      languageRow.nonblankLines += counts.nonblankLines;
      languageRow.blankLines += counts.blankLines;
      languageRow.categories[category] = (languageRow.categories[category] ?? 0) + 1;
      categories[category] ??= { files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0 };
      const row = categories[category];
      row.files += 1;
      row.physicalLines += counts.physicalLines;
      row.nonblankLines += counts.nonblankLines;
      row.blankLines += counts.blankLines;
      filesCounted += 1;
    } catch {
      skipped.unreadable += 1;
    }
  }
  const total = Object.values(categories).reduce((sum, row) => ({
    files: sum.files + row.files,
    physicalLines: sum.physicalLines + row.physicalLines,
    nonblankLines: sum.nonblankLines + row.nonblankLines,
    blankLines: sum.blankLines + row.blankLines,
  }), { files: 0, physicalLines: 0, nonblankLines: 0, blankLines: 0 });
  for (const [key, row] of Object.entries(categories)) categories[key] = calculateLineRatios(row);
  for (const [key, row] of Object.entries(languages)) languages[key] = calculateLineRatios(row);
  const report = {
    schemaVersion: 3,
    countingMethod: "tracked-files; UTF-8 text; physical, nonblank, blank lines and aggregate ratios",
    countingPolicyFingerprint: fingerprintCountingPolicy(),
    filesCounted,
    categories,
    languages,
    files,
    total: calculateLineRatios(total),
    skipped,
  };
  report.reconciliation = reconcileReport(report);
  const validation = validateReportSchema(report);
  if (!validation.valid) throw new Error("LOC report schema validation failed: " + validation.errors.join("; "));
  return report;
}

function main() {
  const paths = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0").filter(Boolean);
  const report = buildReport(paths);
  const output = {
    ...report,
    commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    generatedAt: new Date().toISOString(),
  };
  if (process.argv.includes("--json")) {
    process.stdout.write(JSON.stringify(output, null, 2) + "\n");
    return;
  }
  process.stdout.write("SKYCOIN4444 LOC audit\n");
  process.stdout.write(`Commit: ${output.commit}\nFiles counted: ${output.filesCounted}\n\n`);
  for (const [name, row] of Object.entries(output.categories)) {
    process.stdout.write(`${name}: ${row.physicalLines} physical / ${row.nonblankLines} nonblank lines (${row.files} files)\n`);
  }
  process.stdout.write(`\nTOTAL: ${output.total.physicalLines} physical / ${output.total.nonblankLines} nonblank lines (${output.total.files} files)\n`);
  process.stdout.write(`Skipped: ${JSON.stringify(output.skipped)}\n`);
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) main();

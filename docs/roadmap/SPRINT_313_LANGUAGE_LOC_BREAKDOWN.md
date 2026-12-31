# Sprint 313 — Language-by-language LOC breakdown

## Deliverable
The LOC report now includes a `languages` map in JSON and a sorted language breakdown in the human-readable output. Each language row includes file count, physical lines, nonblank lines, blank lines, and category file counts.

## Classification
The extension map recognizes JavaScript, TypeScript, JSX/TSX, Python, Go, Rust, Java, Kotlin, Ruby, PHP, C/C++, C#, Swift, Scala, Vue, Svelte, SQL, shell, PowerShell, CSS preprocessors, HTML, GraphQL, Prisma, Markdown variants, JSON/YAML/TOML/XML and common repository configuration files. Unknown extensions are labeled `Other`; extensionless Dockerfile and Makefile are recognized explicitly.

## Counting rules
- The same tracked-file scope and exclusions as the existing audit remain in force.
- Test files are attributed to their implementation language and remain separately visible through category counts.
- Language attribution is extension-based, not a parser; mixed-language files are assigned one primary label.
- Totals by language must reconcile with overall category totals and the report total.
- Do not compare reports across different counting-method versions without a new baseline.

## Verification
Added tests for common language labels, configuration files, and unknown extensions. This GitHub authoring step did not execute tests; run `node --test scripts/loc-audit.test.mjs` and `pnpm loc:audit` in CI or a local checkout before merging.

## Interpretation
Language LOC describes repository composition only. It is not a productivity, quality, security, complexity, value, or production-readiness score. No actual language totals are claimed until the audit runs on a checked-out commit.

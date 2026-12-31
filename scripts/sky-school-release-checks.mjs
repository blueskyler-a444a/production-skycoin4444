import { existsSync, readFileSync } from "node:fs";

export function evaluateSkySchoolReleaseReadiness(files) {
  const failures = [];
  const required = [
    "server/sky-school-academy-router.ts",
    "server/sky-school-academy-store.ts",
    "server/sky-school-academy.test.ts",
    "shared/sky-school-catalog.ts",
  ];

  for (const path of required) {
    if (typeof files[path] !== "string") failures.push(`required Sky School release file is missing: ${path}`);
  }
  if (failures.length) return failures;

  const router = files["server/sky-school-academy-router.ts"];
  const store = files["server/sky-school-academy-store.ts"];
  const tests = files["server/sky-school-academy.test.ts"];
  const catalog = files["shared/sky-school-catalog.ts"];

  if (!/progress:\s*protectedProcedure/.test(router)) {
    failures.push("Sky School progress reads must require authentication");
  }
  if (!/submitQuiz:\s*protectedProcedure/.test(router)) {
    failures.push("Sky School quiz submissions must require authentication");
  }
  if (!/answers\.length !== quiz\.questions\.length/.test(store) || !/Number\.isInteger\(answers\[index\]\)/.test(store) || !/answers\[index\] < question\.options\.length/.test(store) || !/scoreQuiz\(quiz, answers\)/.test(store)) {
    failures.push("Sky School quiz submissions must validate answers before server-side scoring");
  }
  if (!/publicQuiz/.test(catalog) || !/correctIndex/.test(catalog)) {
    failures.push("Sky School catalog must retain server-side answer keys and public quiz projection");
  }
  for (const marker of [
    "rejects answer arrays with missing, extra, or out-of-range choices",
    "redacts common private-key and credential formats from tutor input",
    "bounds and normalizes model-generated tutor replies",
  ]) {
    if (!tests.includes(marker)) failures.push(`Sky School regression coverage is missing: ${marker}`);
  }
  return failures;
}

const paths = [
  "server/sky-school-academy-router.ts",
  "server/sky-school-academy-store.ts",
  "server/sky-school-academy.test.ts",
  "shared/sky-school-catalog.ts",
];
const files = Object.fromEntries(paths.map((path) => [
  path,
  existsSync(path) ? readFileSync(path, "utf8") : undefined,
]));
const failures = evaluateSkySchoolReleaseReadiness(files);
if (failures.length) {
  console.error(`SKY SCHOOL RELEASE CHECK BLOCKED (${failures.length} issue(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log("Sky School static release checks passed.");
console.log("This is a source-level gate, not a substitute for tests, CI, database verification, security review, or deployment smoke tests.");

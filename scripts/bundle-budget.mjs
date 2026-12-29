import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dist = "dist/public";
const htmlPath = join(dist, "index.html");
const html = readFileSync(htmlPath, "utf8");
const htmlBytes = statSync(htmlPath).size;

const BUDGETS = {
  htmlBytes: 24_000,
  initialJsBytes: 1_050_000,
  initialCssBytes: 460_000,
  largestJsBytes: 1_100_000,
};

const failures = [];

if (htmlBytes > BUDGETS.htmlBytes) {
  failures.push(`index.html is ${htmlBytes} bytes; budget is ${BUDGETS.htmlBytes}`);
}
if (/id=["']manus-runtime["']/.test(html)) {
  failures.push("production index.html still inlines the Manus runtime");
}

const initialAssets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
let initialJs = 0;
let initialCss = 0;
for (const asset of initialAssets) {
  const file = join(dist, asset.replace(/^\//, ""));
  const size = statSync(file).size;
  if (asset.endsWith(".js")) initialJs += size;
  if (asset.endsWith(".css")) initialCss += size;
}

if (initialJs > BUDGETS.initialJsBytes) {
  failures.push(`initial JS is ${initialJs} bytes; budget is ${BUDGETS.initialJsBytes}`);
}
if (initialCss > BUDGETS.initialCssBytes) {
  failures.push(`initial CSS is ${initialCss} bytes; budget is ${BUDGETS.initialCssBytes}`);
}

const assetsDir = join(dist, "assets");
let largestJs = 0;
let largestName = "";
for (const name of readdirSync(assetsDir)) {
  if (!name.endsWith(".js")) continue;
  const size = statSync(join(assetsDir, name)).size;
  if (size > largestJs) {
    largestJs = size;
    largestName = name;
  }
}
if (largestJs > BUDGETS.largestJsBytes) {
  failures.push(`largest JS chunk ${largestName} is ${largestJs} bytes; budget is ${BUDGETS.largestJsBytes}`);
}

if (failures.length) {
  console.error("BUNDLE BUDGET FAILED");
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      htmlBytes,
      initialJs,
      initialCss,
      largestJs,
      largestName,
      budgets: BUDGETS,
    },
    null,
    2,
  ),
);

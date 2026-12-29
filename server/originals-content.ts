import { SKYCOIN_ORIGINALS, type SkycoinOriginal } from "@shared/skycoin-originals";

export type OriginalAsset = {
  name: string;
  mime: string;
  body: string;
};

const DEVOPS_MD = `# DevOps Starter Kit

A practical kit for a small team that needs repeatable builds, tests, and deploys.

## 1. GitHub Actions CI

Use \`.github/workflows/ci.yml\` as the baseline:

- Check out the repo
- Install from the lockfile
- Run unit tests, type-check, lint, and a production build
- Fail the job if any step fails

Keep secrets in the host's secret store. Never echo tokens.

## 2. Production Dockerfile

The included Dockerfile uses a multi-stage Node build:

1. Install production and build dependencies
2. Compile the client and server
3. Copy only runtime artifacts into a slim image
4. Run as a non-root user
5. Expose the app port and honor \`PORT\`

## 3. Railway deploy

1. Connect the GitHub repo
2. Set \`DATABASE_URL\`, \`JWT_SECRET\`, and public URL variables
3. Confirm the start command is \`node dist/index.js\`
4. Watch the first deploy logs for migration errors
5. Hit \`/api/health\` after the deploy turns SUCCESS

## 4. Cloudflare deploy notes

- Put the site behind HTTPS
- Cache hashed static assets, never cache HTML with auth cookies
- Keep origin firewall rules tight
- Store API tokens in Workers/Pages secrets, not in the repo

## 5. Release checklist

- Migrations applied
- Health check green
- Rollback plan: previous image or previous Railway deploy
- No secrets in logs
`;

const JOB_MD = `# Job Search Pack

## Resume template (one page)

**Name** · City · email · portfolio

**Summary** — 3 lines: role, years, strongest proof.

**Experience**
- Company, title, dates
- Verb + task + measurable result
- Tools used

**Skills** — grouped, honest, current.

**Education / certs**

## Cover letter prompt pack

1. Paste the job post. List the 5 required outcomes.
2. Map each outcome to one story from your work.
3. Draft a 180-word letter: hook, two proofs, close.
4. Remove adjectives that you cannot prove.

## Interview question bank

- Tell me about a deploy that failed. What did you change?
- How do you decide what to test?
- Describe a time you disagreed with a deadline.
- Walk through debugging a production 500.
- How do you handle secrets?
- What would you do in the first 30 days?

Score each answer: situation, action, result, lesson.
`;

const SMB_MD = `# Small Business Launch Kit

Educational templates only. Not legal, tax, or accounting advice.

## LLC checklist

1. Choose a distinguishable legal name and check the state registry
2. Appoint a registered agent
3. File articles of organization
4. Get an EIN from the IRS
5. Open a business bank account
6. Write an operating agreement
7. Check city/county licenses
8. Calendar annual report dates
9. Separate personal and business expenses from day one

## Invoice fields

Invoice number, issue date, due date, seller, buyer, line items, tax if required, payment instructions, late fee policy.

## Simple services contract outline

Parties, scope, out of scope, timeline, fees, change requests, IP ownership, confidentiality, termination, limitation of liability, governing law.

## 30-day social calendar

Week 1: who you help
Week 2: how the work is done
Week 3: proof and process
Week 4: offer and FAQ

Post 4 times a week. One teaching post, one proof post, one behind-the-scenes post, one offer.
`;

const FAMILY_MD = `# Family Budget & Meal Planner

## Weekly budget

Income this week:
Fixed bills:
Groceries:
Transport:
Kids / school:
Sinking funds:
Fun:
Leftover:

Rule: groceries get a hard cap before extras.

## Meal rotation

Mon: sheet-pan chicken and vegetables
Tue: bean chili
Wed: pasta with frozen veg
Thu: breakfast-for-dinner
Fri: homemade pizza or leftovers
Sat: soup
Sun: rice bowl

## Grocery list groups

Produce, protein, dairy, grains, frozen, pantry, household.

## Leftover map

Chili → stuffed potatoes
Roast veg → fried rice
Chicken → wraps
`;

const KIDS_MD = `# Kids Learning Activity Pack

Ages 4–8. Adult nearby.

## How to use

Print one page at a time. Stop while it is still fun. Praise effort.

## Activities

1. Trace the path from star to moon
2. Count the apples, then circle the matching number
3. Color by number: 1 sun, 2 leaf, 3 sky
4. Kindness card: draw one helpful act
5. Maze: help the fox find the lantern
6. Pattern train: circle, square, circle, square, ?
7. Rhyme match: cat / hat, dog / log
8. Nature walk tally: 5 things that are green

No licensed characters. All pages are original Skycoin4444 drawings.
`;

const CRYPTO_MD = `# Crypto Safety Guide

Educational only. Not investment, tax, or legal advice.

## Wallet basics

- A seed phrase is the wallet. Anyone with the words can empty it.
- Write seeds offline. Never photograph them. Never paste them into a website or chat.
- Hardware wallets reduce malware risk; they do not fix phishing.

## Before you sign

1. Read the site URL character by character
2. Confirm the network
3. Read the approval: token, spender, amount
4. Reject unlimited approvals you do not understand
5. Use a separate wallet for experiments

## Common scams

- Fake support asking for your seed
- "Send 1 ETH, get 2 back"
- Impersonator airdrops
- Malicious token approvals
- Clipboard address swap
- Romance or job offers that move to crypto

## If something feels urgent, stop

Scammers manufacture urgency. Close the tab. Verify through a bookmark you already trust.
`;

const PROMPT_MD = `# AI Prompt Pack for Creators

Keep a human as editor. Do not publish unchecked claims.

## Outline frame

Role: You are a careful editor.
Goal: Outline a {format} for {audience} about {topic}.
Constraints: no invented statistics, mark assumptions, 7 sections max.

## Edit frame

Tighten this draft. Keep my voice. Flag claims that need a source. Return: revised draft, then a 5-bullet change list.

## Product photo brief

Describe lighting, background, crop, and what must stay accurate. Do not invent logos or certifications.

## Newsletter

Write a 180-word note. One idea, one example, one action. No hype.

## Critique loop

Score the draft 1–5 on clarity, usefulness, and honesty. Then rewrite the weakest paragraph only.
`;

const FITNESS_MD = `# Fitness 30-Day Plan

Educational only. Consult a qualified professional before starting. Stop if you feel pain, dizziness, or chest discomfort.

## Rules

- Warm up 5 minutes
- Rest days are part of the plan
- Log the session even if it was short
- Walk on recovery days

## Weeks

Week 1: 10 squats, 8 incline push-ups, 20-second plank, 15-minute walk
Week 2: 12 squats, 10 push-ups, 25-second plank, 20-minute walk
Week 3: 15 squats, 8 reverse lunges/leg, 30-second plank, 25-minute walk
Week 4: 3 rounds of the week-3 circuit, 30-minute walk

Days 7, 14, 21, 28 are rest or easy walk only.
`;

const CONTENT: Record<string, { markdown: string; extras: OriginalAsset[] }> = {
  "SO-DEVOPS-STARTER": {
    markdown: DEVOPS_MD,
    extras: [
      {
        name: "github-actions-ci.yml",
        mime: "text/yaml",
        body: `name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
      - run: npm run check
      - run: npm run build
`,
      },
      {
        name: "Dockerfile",
        mime: "text/plain",
        body: `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./
USER app
EXPOSE 3000
CMD ["node", "dist/index.js"]
`,
      },
      {
        name: "railway-deploy.md",
        mime: "text/markdown",
        body: "# Railway deploy\n\n1. New project from GitHub.\n2. Set env vars.\n3. Confirm health check.\n4. Keep a previous successful deploy for rollback.\n",
      },
      {
        name: "cloudflare-deploy.md",
        mime: "text/markdown",
        body: "# Cloudflare notes\n\nCache hashed assets. Do not cache authenticated HTML. Store tokens as secrets.\n",
      },
    ],
  },
  "SO-JOB-SEARCH": {
    markdown: JOB_MD,
    extras: [
      { name: "resume-template.md", mime: "text/markdown", body: JOB_MD },
      { name: "cover-letter-prompts.txt", mime: "text/plain", body: "Paste the job post.\nList 5 outcomes.\nMap each to a proof.\nDraft 180 words.\n" },
      { name: "interview-bank.txt", mime: "text/plain", body: "Failed deploy?\nWhat do you test?\nDeadline conflict?\nProduction 500?\nSecrets?\nFirst 30 days?\n" },
    ],
  },
  "SO-SMB-LAUNCH": {
    markdown: SMB_MD,
    extras: [
      { name: "llc-checklist.md", mime: "text/markdown", body: SMB_MD },
      { name: "invoice-template.txt", mime: "text/plain", body: "INVOICE\nNumber:\nDate:\nDue:\nBill to:\nItems:\nTotal:\nPay to:\n" },
      { name: "services-contract-outline.md", mime: "text/markdown", body: SMB_MD },
      { name: "social-calendar-30d.txt", mime: "text/plain", body: "Week 1 who you help\nWeek 2 process\nWeek 3 proof\nWeek 4 offer\n" },
    ],
  },
  "SO-FAMILY-PLANNER": {
    markdown: FAMILY_MD,
    extras: [
      { name: "weekly-budget.txt", mime: "text/plain", body: FAMILY_MD },
      { name: "meal-rotation.txt", mime: "text/plain", body: FAMILY_MD },
    ],
  },
  "SO-KIDS-LEARNING": {
    markdown: KIDS_MD,
    extras: [
      { name: "parent-guide.md", mime: "text/markdown", body: KIDS_MD },
      { name: "count-and-trace.txt", mime: "text/plain", body: "Trace: star ---- moon\nCount: * * * * *  How many?\nPattern: O [] O [] ?\n" },
    ],
  },
  "SO-CRYPTO-SAFETY": {
    markdown: CRYPTO_MD,
    extras: [
      { name: "wallet-checklist.txt", mime: "text/plain", body: CRYPTO_MD },
      { name: "scam-spotting.txt", mime: "text/plain", body: "Never share a seed.\nNever trust urgent support DMs.\nVerify URLs from bookmarks.\n" },
    ],
  },
  "SO-AI-PROMPTS": {
    markdown: PROMPT_MD,
    extras: [
      { name: "prompt-library.md", mime: "text/markdown", body: PROMPT_MD },
    ],
  },
  "SO-FITNESS-30": {
    markdown: FITNESS_MD,
    extras: [
      { name: "30-day-log.txt", mime: "text/plain", body: "Day, session, minutes, notes, rest day?\n" },
    ],
  },
};

export function getOriginalMarkdown(sku: string) {
  return CONTENT[sku]?.markdown ?? null;
}

export function listOriginalSourceFiles(product: SkycoinOriginal): OriginalAsset[] {
  const pack = CONTENT[product.sku];
  if (!pack) return [];
  return [
    { name: product.files.find((file) => file.kind === "md")?.name ?? `${product.sku}.md`, mime: "text/markdown", body: pack.markdown },
    ...pack.extras,
  ];
}

export function listSeededOriginals() {
  return SKYCOIN_ORIGINALS.filter((item) => CONTENT[item.sku]);
}

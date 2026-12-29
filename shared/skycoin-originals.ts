export type OriginalFileKind = "pdf" | "zip" | "md" | "txt";

export type SkycoinOriginal = {
  sku: string;
  title: string;
  description: string;
  priceCents: number;
  charityAllocationBps: number;
  charityCauseId: string | null;
  coverPath: string;
  previewPath: string;
  files: Array<{ name: string; kind: OriginalFileKind; label: string }>;
  disclaimer: string | null;
  tags: string[];
};

export const SKYCOIN_ORIGINALS: SkycoinOriginal[] = [
  {
    sku: "SO-DEVOPS-STARTER",
    title: "DevOps Starter Kit",
    description: "CI/CD templates for GitHub Actions, production Dockerfiles, and deploy guides for Railway and Cloudflare. Written for a small team that wants repeatable deploys without a platform group.",
    priceCents: 2900,
    charityAllocationBps: 1000,
    charityCauseId: "education",
    coverPath: "/originals/SO-DEVOPS-STARTER.svg",
    previewPath: "/originals/SO-DEVOPS-STARTER-preview.svg",
    files: [
      { name: "devops-starter-kit.pdf", kind: "pdf", label: "Printable field guide" },
      { name: "devops-starter-kit.zip", kind: "zip", label: "Templates and workflows" },
      { name: "devops-starter-kit.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: null,
    tags: ["devops", "ci", "docker", "railway", "cloudflare"],
  },
  {
    sku: "SO-JOB-SEARCH",
    title: "Job Search Pack",
    description: "Resume templates, a cover-letter prompt pack, and an interview question bank for operators, engineers, and career switchers.",
    priceCents: 1900,
    charityAllocationBps: 1000,
    charityCauseId: "education",
    coverPath: "/originals/SO-JOB-SEARCH.svg",
    previewPath: "/originals/SO-JOB-SEARCH-preview.svg",
    files: [
      { name: "job-search-pack.pdf", kind: "pdf", label: "Printable pack" },
      { name: "job-search-pack.zip", kind: "zip", label: "Templates and prompts" },
      { name: "job-search-pack.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: null,
    tags: ["career", "resume", "interview"],
  },
  {
    sku: "SO-SMB-LAUNCH",
    title: "Small Business Launch Kit",
    description: "LLC formation checklist, invoice and contract templates, and a 30-day social content calendar for a first lawful launch.",
    priceCents: 2400,
    charityAllocationBps: 800,
    charityCauseId: "education",
    coverPath: "/originals/SO-SMB-LAUNCH.svg",
    previewPath: "/originals/SO-SMB-LAUNCH-preview.svg",
    files: [
      { name: "smb-launch-kit.pdf", kind: "pdf", label: "Printable kit" },
      { name: "smb-launch-kit.zip", kind: "zip", label: "Templates" },
      { name: "smb-launch-kit.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: "Templates are educational starting points, not legal, tax, or accounting advice.",
    tags: ["business", "llc", "invoice", "contracts"],
  },
  {
    sku: "SO-FAMILY-PLANNER",
    title: "Family Budget & Meal Planner",
    description: "A weekly budget sheet, grocery planner, leftover map, and simple dinner rotation a household can actually keep.",
    priceCents: 1400,
    charityAllocationBps: 1200,
    charityCauseId: "clean-water",
    coverPath: "/originals/SO-FAMILY-PLANNER.svg",
    previewPath: "/originals/SO-FAMILY-PLANNER-preview.svg",
    files: [
      { name: "family-budget-meal-planner.pdf", kind: "pdf", label: "Printable planner" },
      { name: "family-budget-meal-planner.zip", kind: "zip", label: "Worksheets" },
      { name: "family-budget-meal-planner.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: null,
    tags: ["family", "budget", "meals"],
  },
  {
    sku: "SO-KIDS-LEARNING",
    title: "Kids Learning Activity Pack",
    description: "Printable tracing, counting, maze, and kindness pages for ages 4–8. Original drawings, no licensed characters.",
    priceCents: 1200,
    charityAllocationBps: 1500,
    charityCauseId: "education",
    coverPath: "/originals/SO-KIDS-LEARNING.svg",
    previewPath: "/originals/SO-KIDS-LEARNING-preview.svg",
    files: [
      { name: "kids-learning-activity-pack.pdf", kind: "pdf", label: "Printable activities" },
      { name: "kids-learning-activity-pack.zip", kind: "zip", label: "Printable pages" },
      { name: "kids-learning-activity-pack.md", kind: "md", label: "Parent guide" },
    ],
    disclaimer: "Adult supervision recommended for scissors and kitchen activities.",
    tags: ["kids", "printables", "learning"],
  },
  {
    sku: "SO-CRYPTO-SAFETY",
    title: "Crypto Safety Guide",
    description: "Wallet hygiene, seed-phrase handling, approval risks, and scam spotting. Educational only.",
    priceCents: 1600,
    charityAllocationBps: 1000,
    charityCauseId: "education",
    coverPath: "/originals/SO-CRYPTO-SAFETY.svg",
    previewPath: "/originals/SO-CRYPTO-SAFETY-preview.svg",
    files: [
      { name: "crypto-safety-guide.pdf", kind: "pdf", label: "Printable guide" },
      { name: "crypto-safety-guide.zip", kind: "zip", label: "Checklists" },
      { name: "crypto-safety-guide.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: "Educational material only. Not investment, tax, or legal advice. Never share seed phrases.",
    tags: ["crypto", "security", "scams"],
  },
  {
    sku: "SO-AI-PROMPTS",
    title: "AI Prompt Pack for Creators",
    description: "Reusable prompt frames for outlines, editing, product photos briefs, newsletters, and critique loops. Built to keep a human in charge of the final work.",
    priceCents: 1700,
    charityAllocationBps: 800,
    charityCauseId: "education",
    coverPath: "/originals/SO-AI-PROMPTS.svg",
    previewPath: "/originals/SO-AI-PROMPTS-preview.svg",
    files: [
      { name: "ai-prompt-pack.pdf", kind: "pdf", label: "Printable pack" },
      { name: "ai-prompt-pack.zip", kind: "zip", label: "Prompt library" },
      { name: "ai-prompt-pack.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: null,
    tags: ["ai", "creators", "prompts"],
  },
  {
    sku: "SO-FITNESS-30",
    title: "Fitness 30-Day Plan",
    description: "A progressive bodyweight and walking plan with warm-ups, rest days, and a simple log. Built for beginners returning to movement.",
    priceCents: 1500,
    charityAllocationBps: 1000,
    charityCauseId: "clean-water",
    coverPath: "/originals/SO-FITNESS-30.svg",
    previewPath: "/originals/SO-FITNESS-30-preview.svg",
    files: [
      { name: "fitness-30-day-plan.pdf", kind: "pdf", label: "Printable plan" },
      { name: "fitness-30-day-plan.zip", kind: "zip", label: "Logs and plan" },
      { name: "fitness-30-day-plan.md", kind: "md", label: "Markdown handbook" },
    ],
    disclaimer: "Educational only. Consult a qualified professional before starting a new exercise plan. Stop if you feel pain, dizziness, or chest discomfort.",
    tags: ["fitness", "habit", "beginner"],
  },
];

export function getSkycoinOriginal(sku: string) {
  return SKYCOIN_ORIGINALS.find((item) => item.sku === sku) ?? null;
}

export function listPublishedOriginals() {
  return SKYCOIN_ORIGINALS;
}

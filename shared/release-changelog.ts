export type ChangelogStatus = "Live" | "Beta" | "Planned";

export type ChangelogEntry = {
  id: string;
  date: string;
  title: string;
  summary: string;
  status: ChangelogStatus;
  areas: string[];
};

/** Public notes sourced from merged main history. No invented metrics. */
export const RELEASE_CHANGELOG: ChangelogEntry[] = [
  {
    id: "pr-56",
    date: "2026-12-29",
    title: "Blackjack play locks and chip dead-ends",
    summary: "Guest blackjack limits and chip refill paths were repaired so a locked table can recover.",
    status: "Live",
    areas: ["Gaming"],
  },
  {
    id: "pr-54",
    date: "2026-12-29",
    title: "Image, avatar, and banner uploads",
    summary: "Uploads persist through a fallback store when object storage is unavailable.",
    status: "Live",
    areas: ["Profile", "Social"],
  },
  {
    id: "pr-48",
    date: "2026-12-29",
    title: "TRUMP and DOGE hub",
    summary: "Coin desks show live tickers with a volatility disclaimer. These are independent external assets.",
    status: "Live",
    areas: ["Markets"],
  },
  {
    id: "pr-51",
    date: "2026-12-29",
    title: "Live audit bug fixes",
    summary: "Follow-up repairs from a live-site audit landed on main.",
    status: "Live",
    areas: ["Platform"],
  },
  {
    id: "pr-46",
    date: "2026-12-29",
    title: "Weighted community voting",
    summary: "Non-binding community polls landed with weighted ballots.",
    status: "Live",
    areas: ["Community"],
  },
  {
    id: "pr-45",
    date: "2026-12-29",
    title: "Super Shop checkout polish",
    summary: "Shop checkout stays Stripe test-mode and SKY444T sandbox accounting.",
    status: "Beta",
    areas: ["Shop"],
  },
  {
    id: "pr-47",
    date: "2026-12-29",
    title: "HOPE AI chat polish",
    summary: "HOPE chat replies and empty states were tightened. Offline fallback stays honest.",
    status: "Live",
    areas: ["HOPE"],
  },
  {
    id: "pr-44",
    date: "2026-12-29",
    title: "Charity full circle",
    summary: "Charity quests, impact meter, and public receipts were connected on the charity hub.",
    status: "Live",
    areas: ["Charity"],
  },
  {
    id: "pr-41",
    date: "2026-12-29",
    title: "Email login flow",
    summary: "Email sign-in stays fail-closed unless ENABLE_EMAIL_LOGIN is true.",
    status: "Beta",
    areas: ["Account"],
  },
  {
    id: "pr-40",
    date: "2026-12-29",
    title: "Casino lobby, roulette, and crypto originals",
    summary: "Guest casino lobby and additional demo-chip tables landed.",
    status: "Live",
    areas: ["Gaming"],
  },
  {
    id: "pr-39",
    date: "2026-12-29",
    title: "Shared LLM client and live HOPE",
    summary: "HOPE uses a shared LLM adapter and reports provider status without inventing answers.",
    status: "Live",
    areas: ["HOPE"],
  },
  {
    id: "pr-31",
    date: "2026-12-29",
    title: "Charity impact calculator and pledge card",
    summary: "Modeled charity calculator and shareable pledge card landed on the karma hub.",
    status: "Live",
    areas: ["Charity"],
  },
  {
    id: "sky-school-2",
    date: "2026-12-29",
    title: "Sky School 2.0 and missing-area hubs",
    summary: "Bite-size tracks, certificates, events, wallet overview, help, changelog, creator tools, and a unified notifications center.",
    status: "Beta",
    areas: ["School", "Platform"],
  },
];

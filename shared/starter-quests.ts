export const STARTER_QUEST_STEPS = [
  {
    id: "save-pgp-key",
    title: "Save Your 1-Tap PGP Key",
    summary: "Create or confirm your browser PGP identity.",
    href: "/signup",
    rewardSky444t: 20,
    rewardXp: 25,
  },
  {
    id: "spin-charity-wager",
    title: "Spin 1 Charity Wager",
    summary: "Play a charity arcade round on /gaming.",
    href: "/gaming",
    rewardSky444t: 15,
    rewardXp: 20,
  },
  {
    id: "send-first-tip",
    title: "Send Your First Tip",
    summary: "Send any SKY444T tip on social, boards, dating, live, or messages.",
    href: "/social",
    rewardSky444t: 15,
    rewardXp: 20,
  },
  {
    id: "post-or-reply-board",
    title: "Post or Reply on a Board",
    summary: "Start a thread or reply on /boards or /social.",
    href: "/boards",
    rewardSky444t: 15,
    rewardXp: 20,
  },
  {
    id: "explore-dating",
    title: "Explore Dating & Enter a Raffle or Super-Gift",
    summary: "Visit /dating, then enter a Charity Date Raffle or send a Super-Gift.",
    href: "/dating",
    rewardSky444t: 35,
    rewardXp: 40,
  },
] as const;

export type StarterQuestStepId = (typeof STARTER_QUEST_STEPS)[number]["id"];

export const STARTER_QUEST_TOTAL_SKY444T = STARTER_QUEST_STEPS.reduce((sum, step) => sum + step.rewardSky444t, 0);
export const STARTER_QUEST_TOTAL_XP = STARTER_QUEST_STEPS.reduce((sum, step) => sum + step.rewardXp, 0);

export function isStarterQuestStepId(value: string): value is StarterQuestStepId {
  return STARTER_QUEST_STEPS.some((step) => step.id === value);
}

export function starterQuestById(id: StarterQuestStepId) {
  return STARTER_QUEST_STEPS.find((step) => step.id === id)!;
}

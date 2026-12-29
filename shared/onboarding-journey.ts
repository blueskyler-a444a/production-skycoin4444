export const ONBOARDING_INTERESTS = [
  { id: "learning", label: "Learning", blurb: "Sky School lessons and quizzes." },
  { id: "tech", label: "Tech", blurb: "Coding help, PGP, and HOPE explanations." },
  { id: "community", label: "Community", blurb: "Feed posts, boards, and hangouts." },
  { id: "marketplace", label: "Marketplace", blurb: "Super Shop products and catalog browsing." },
  { id: "games", label: "Games", blurb: "Casual games and charity arcade previews." },
] as const;

export type OnboardingInterest = (typeof ONBOARDING_INTERESTS)[number]["id"];

export const ONBOARDING_STEPS = [
  { id: "signup", title: "Create an account", blurb: "Email or PGP. You can skip and keep going as a guest." },
  { id: "hope", title: "Meet HOPE", blurb: "HOPE is the hub for search, lessons, shop help, and next steps." },
  { id: "interests", title: "Choose interests", blurb: "Pick what you care about so the dashboard can stay useful." },
  { id: "activity", title: "Complete a first activity", blurb: "A lesson, discussion, or product matched to your interests." },
  { id: "dashboard", title: "Your dashboard", blurb: "Progress, notifications, streaks, and next steps." },
] as const;

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number]["id"];

export type OnboardingActivity = {
  interest: OnboardingInterest;
  title: string;
  href: string;
  kind: "lesson" | "discussion" | "product" | "game" | "hope";
};

export const ONBOARDING_ACTIVITIES: Record<OnboardingInterest, OnboardingActivity> = {
  learning: { interest: "learning", title: "Open a Sky School lesson", href: "/sky-school", kind: "lesson" },
  tech: { interest: "tech", title: "Ask HOPE to explain a concept", href: "/hope", kind: "hope" },
  community: { interest: "community", title: "Read the community feed", href: "/social", kind: "discussion" },
  marketplace: { interest: "marketplace", title: "Browse a Super Shop product", href: "/shop", kind: "product" },
  games: { interest: "games", title: "Try a casual game", href: "/gaming", kind: "game" },
};

export function suggestOnboardingActivity(interests: string[]): OnboardingActivity {
  const first = ONBOARDING_INTERESTS.find((item) => interests.includes(item.id))?.id ?? "learning";
  return ONBOARDING_ACTIVITIES[first];
}

export function isOnboardingInterest(value: string): value is OnboardingInterest {
  return ONBOARDING_INTERESTS.some((item) => item.id === value);
}

export type EventStatus = "Live" | "Beta" | "Planned";

export type CommunityEvent = {
  id: string;
  title: string;
  summary: string;
  kind: "community" | "tournament" | "study";
  status: EventStatus;
  startsAt: string;
  href: string;
  prizeLabel: string;
};

/** Official calendar. RSVP counts come from the database, never from this list. */
export const COMMUNITY_EVENTS: CommunityEvent[] = [
  {
    id: "school-study-hall",
    title: "Sky School study hall",
    summary: "Open a 2.0 track, finish one bite-size lesson, and ask HOPE a grounded question.",
    kind: "study",
    status: "Live",
    startsAt: "2026-12-30T18:00:00.000Z",
    href: "/sky-school",
    prizeLabel: "XP and streak progress. SKY444T study credit only when token features are on.",
  },
  {
    id: "trivia-night",
    title: "Trivia night from Sky School quizzes",
    summary: "Trivia Blitz draws from the published Sky School question bank.",
    kind: "community",
    status: "Live",
    startsAt: "2026-12-31T01:00:00.000Z",
    href: "/gaming",
    prizeLabel: "Arcade score and charity impact points. No cash prize.",
  },
  {
    id: "demo-chip-blackjack",
    title: "Demo-chip blackjack sit-and-go",
    summary: "Guest blackjack table with demo chips. Prizes are demo chips with $0 cash value.",
    kind: "tournament",
    status: "Beta",
    startsAt: "2027-01-02T20:00:00.000Z",
    href: "/game/blackjack",
    prizeLabel: "Demo-chip prize pool. Chips cannot cash out or convert to SKY444T.",
  },
  {
    id: "paper-trade-clinic",
    title: "Trading Center paper clinic",
    summary: "Walk the Trading & Risk track, then open the Trading Center for paper practice.",
    kind: "study",
    status: "Beta",
    startsAt: "2027-01-04T18:00:00.000Z",
    href: "/trading",
    prizeLabel: "No cash prize. Paper practice only.",
  },
  {
    id: "creator-link-night",
    title: "Creator link-in-bio workshop",
    summary: "Pin a post, publish a public links page, and keep profile copy honest.",
    kind: "community",
    status: "Planned",
    startsAt: "2027-01-08T19:00:00.000Z",
    href: "/creator-tools",
    prizeLabel: "No prize. Workshop only.",
  },
];

export const DEMO_CHIP_TOURNAMENTS = COMMUNITY_EVENTS.filter((event) => event.kind === "tournament");

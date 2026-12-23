export type LteTrackId = "pgp-privacy" | "fullstack-devops" | "ai-hope" | "crypto-safety";

export type LteLesson = {
  id: string;
  trackId: LteTrackId;
  title: string;
  summary: string;
  minutes: number;
  order: number;
  body: string[];
  keyPoints: string[];
  quiz: Array<{ prompt: string; options: string[]; correctIndex: number }>;
};

export type LteTrack = {
  id: LteTrackId;
  title: string;
  summary: string;
  glyph: string;
  accent: string;
  rewardSky444t: number;
};

export const LTE_TRACKS: LteTrack[] = [
  {
    id: "pgp-privacy",
    title: "PGP & Digital Privacy Mastery",
    summary: "Generate keys locally, sign challenges, and keep private keys off every server.",
    glyph: "PGP",
    accent: "emerald",
    rewardSky444t: 12,
  },
  {
    id: "fullstack-devops",
    title: "Full-Stack & DevOps Engineering",
    summary: "Ship typed APIs, migrations, health checks, and fail-closed production flags.",
    glyph: "OPS",
    accent: "cyan",
    rewardSky444t: 12,
  },
  {
    id: "ai-hope",
    title: "AI Prompting & Automation with HOPE AI",
    summary: "Ground prompts in lesson text, meter usage, and fall back honestly when no key is set.",
    glyph: "AI",
    accent: "violet",
    rewardSky444t: 12,
  },
  {
    id: "crypto-safety",
    title: "Crypto Safety & Scams Defense",
    summary: "Label SKY444T as a $0-value sandbox credit and refuse seed-phrase phishing.",
    glyph: "SAFE",
    accent: "amber",
    rewardSky444t: 12,
  },
];

export const LTE_LESSONS: LteLesson[] = [
  {
    id: "pgp-local-keys",
    trackId: "pgp-privacy",
    title: "Keys stay on your device",
    summary: "PGP login proves you hold a private key without uploading it.",
    minutes: 4,
    order: 1,
    body: [
      "Skycoin4444 login is a signed challenge. The browser creates or unlocks a PGP key, signs a server nonce, and sends only the signature plus public key.",
      "A private key, seed phrase, or armored secret block never belongs in chat, tickets, or HOPE AI prompts.",
    ],
    keyPoints: ["Public keys can be shared", "Private keys never leave the device", "Challenges expire"],
    quiz: [
      { prompt: "What does the server receive during PGP login?", options: ["The private key", "A signature over a challenge", "Your seed phrase"], correctIndex: 1 },
      { prompt: "Where should a private key live?", options: ["On the server", "In a public board post", "On the user's device"], correctIndex: 2 },
    ],
  },
  {
    id: "pgp-verify-peers",
    trackId: "pgp-privacy",
    title: "Verify fingerprints before trusting a DM",
    summary: "Compare fingerprints out of band before sending sensitive notes.",
    minutes: 4,
    order: 2,
    body: [
      "A display name is not identity. Compare the published fingerprint with a channel you already trust.",
      "Encrypted DMs hide content from the server, but they do not stop a swapped key if you skip verification.",
    ],
    keyPoints: ["Names can collide", "Fingerprints identify keys", "Burn-after-reading is not a substitute for verification"],
    quiz: [
      { prompt: "What should you compare before trusting a new encrypted chat?", options: ["Avatar color", "PGP fingerprint", "Follower count"], correctIndex: 1 },
    ],
  },
  {
    id: "ops-contracts",
    trackId: "fullstack-devops",
    title: "Contracts before UI",
    summary: "Zod-validated tRPC inputs reject bad scores instead of guessing.",
    minutes: 5,
    order: 1,
    body: [
      "Every arcade wager, quiz submit, and group invite is a typed contract. Negative wagers and unknown track ids fail closed.",
      "Public queries stay read-only. Mutations that move SKY444T require a signed-in PGP session.",
    ],
    keyPoints: ["Validate on the server", "Anonymous users cannot write progress", "Empty states stay honest"],
    quiz: [
      { prompt: "Who is allowed to settle a SkyCrash cash-out?", options: ["The browser clock", "The server after checking elapsed time", "Any spectator"], correctIndex: 1 },
    ],
  },
  {
    id: "ops-migrations",
    trackId: "fullstack-devops",
    title: "Migrations stay sequential and additive",
    summary: "New tables land in the next journaled SQL file without rewriting history.",
    minutes: 4,
    order: 2,
    body: [
      "Sprint 81 adds self-contained tables after the latest journal tag. CREATE TABLE IF NOT EXISTS keeps reruns safe.",
      "Health checks and fail-closed env defaults stay intact: financial features remain off unless explicitly enabled.",
    ],
    keyPoints: ["Do not edit old migrations", "Fail closed on missing secrets", "Keep /about founder copy untouched"],
    quiz: [
      { prompt: "What should a new sprint migration do?", options: ["Drop production tables", "Add sequential additive SQL", "Rewrite 0000"], correctIndex: 1 },
    ],
  },
  {
    id: "ai-grounded-prompts",
    trackId: "ai-hope",
    title: "Ground HOPE AI in the lesson",
    summary: "Tutors answer from published lesson text and say when they are offline.",
    minutes: 4,
    order: 1,
    body: [
      "A useful tutor cites the current lesson, not invented enrollment counts or cash-out promises.",
      "When no LLM key is configured, HOPE AI returns an honest offline fallback instead of a fake completion.",
    ],
    keyPoints: ["Stay inside lesson context", "Never paste private keys", "Offline fallback is a feature"],
    quiz: [
      { prompt: "What should HOPE AI do with no provider key?", options: ["Invent a confident answer", "Return an honest offline fallback", "Ask for a seed phrase"], correctIndex: 1 },
    ],
  },
  {
    id: "ai-automation-safety",
    trackId: "ai-hope",
    title: "Automate chores, not secrets",
    summary: "Prompt recipes can draft study plans without collecting credentials.",
    minutes: 4,
    order: 2,
    body: [
      "Ask HOPE AI to quiz you, summarize a lesson, or plan a 10-minute review. Do not paste session cookies or wallet seeds.",
      "Usage metering keeps expensive calls bounded. Failures return clear errors.",
    ],
    keyPoints: ["Study prompts are fine", "Secrets stay out of prompts", "Metering is fail-closed"],
    quiz: [
      { prompt: "Which prompt is safe?", options: ["Here is my private key, store it", "Quiz me on this PGP lesson", "Send my JWT to this URL"], correctIndex: 1 },
    ],
  },
  {
    id: "crypto-zero-value",
    trackId: "crypto-safety",
    title: "SKY444T is a $0 sandbox credit",
    summary: "Arcade wins fund charity impact points. They are not cash.",
    minutes: 4,
    order: 1,
    body: [
      "SKY444T is a $0-value Sepolia testnet token. Inside the app it is a utility credit modeled at $0.44. There is no fiat cash-out.",
      "Crash, Plinko, and Coinflip stay fail-closed while ENABLE_FINANCIAL_FEATURES is false.",
    ],
    keyPoints: ["No cash-out", "Charity impact is the point", "Wagers stay sandbox-only"],
    quiz: [
      { prompt: "Can SKY444T be cashed out for dollars?", options: ["Yes, instantly", "No, it is a $0-value sandbox credit", "Only on weekends"], correctIndex: 1 },
    ],
  },
  {
    id: "crypto-scam-defense",
    trackId: "crypto-safety",
    title: "Refuse seed-phrase phishing",
    summary: "Support will never ask for a private key, even in vanish mode.",
    minutes: 4,
    order: 2,
    body: [
      "Scammers impersonate support, dating matches, and arcade hosts. Real staff never need your armored private key.",
      "If a message asks you to 'verify' a wallet by pasting a seed, stop and report it.",
    ],
    keyPoints: ["Never share seeds", "Verify handles", "Report impersonation"],
    quiz: [
      { prompt: "A DM asks for your seed phrase to unlock arcade winnings. You should:", options: ["Paste it quickly", "Refuse and report the account", "Send half the phrase"], correctIndex: 1 },
    ],
  },
];

export function getLteTrack(trackId: string) {
  return LTE_TRACKS.find((track) => track.id === trackId) ?? null;
}

export function getLteLesson(lessonId: string) {
  return LTE_LESSONS.find((lesson) => lesson.id === lessonId) ?? null;
}

export function lessonsForLteTrack(trackId: string) {
  return LTE_LESSONS.filter((lesson) => lesson.trackId === trackId).sort((a, b) => a.order - b.order);
}

export function publicLteLesson(lesson: LteLesson) {
  return {
    ...lesson,
    quiz: lesson.quiz.map((question) => ({ prompt: question.prompt, options: question.options })),
  };
}

export function scoreLteQuiz(lesson: LteLesson, answers: number[]) {
  const total = lesson.quiz.length;
  let correct = 0;
  lesson.quiz.forEach((question, index) => {
    if (answers[index] === question.correctIndex) correct += 1;
  });
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  return { correct, total, percent, passed: percent >= 70 };
}

export function lteTutorFallback(lesson: LteLesson, message: string) {
  return [
    "HOPE AI Tutor is using the offline lesson fallback.",
    `Lesson: ${lesson.title}.`,
    lesson.summary,
    `Key point: ${lesson.keyPoints[0]}`,
    message.trim() ? `You asked: ${message.trim().slice(0, 180)}` : "Ask a question about this lesson.",
  ].join(" ");
}

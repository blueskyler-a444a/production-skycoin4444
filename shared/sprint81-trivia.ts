import { SKY_SCHOOL_QUIZZES } from "./sky-school-catalog";

export type TriviaQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  topic: "crypto" | "devops" | "ai" | "school";
};

export const TRIVIA_BLITZ_QUESTIONS: TriviaQuestion[] = [
  { id: "t1", topic: "crypto", prompt: "SKY444T in this app is best described as:", options: ["A cash payout token", "A $0-value Sepolia sandbox credit", "A bank deposit"], correctIndex: 1 },
  { id: "t2", topic: "crypto", prompt: "A seed phrase should be:", options: ["Pasted into support chat", "Kept offline and private", "Posted on a board"], correctIndex: 1 },
  { id: "t3", topic: "devops", prompt: "A fail-closed financial flag means:", options: ["Guess a default payout", "Refuse the money movement", "Retry forever"], correctIndex: 1 },
  { id: "t4", topic: "devops", prompt: "Health checks should report:", options: ["Invented uptime", "Real process readiness", "User passwords"], correctIndex: 1 },
  { id: "t5", topic: "ai", prompt: "HOPE AI without a provider key should:", options: ["Hallucinate a win", "Return an honest fallback", "Ask for a private key"], correctIndex: 1 },
  { id: "t6", topic: "ai", prompt: "A grounded tutor answers from:", options: ["Random tweets", "The published lesson text", "Private DMs"], correctIndex: 1 },
  { id: "t7", topic: "crypto", prompt: "Provably fair rounds disclose:", options: ["Only the payout", "Server seed hash, then the seed after settle", "The house password"], correctIndex: 1 },
  { id: "t8", topic: "devops", prompt: "Migrations should be:", options: ["Edited in place after ship", "Sequential and additive", "Dropped weekly"], correctIndex: 1 },
  { id: "t9", topic: "crypto", prompt: "Charity arcade rounds send what share of the pool to charity?", options: ["0%", "10%", "100% of the winner payout only"], correctIndex: 1 },
  { id: "t10", topic: "ai", prompt: "Prompting HOPE AI with a private key is:", options: ["Required", "Unsafe and forbidden", "A study streak bonus"], correctIndex: 1 },
  { id: "t11", topic: "devops", prompt: "Anonymous callers may:", options: ["Move another user's SKY444T", "Read public catalogs", "Issue certificates"], correctIndex: 1 },
  { id: "t12", topic: "crypto", prompt: "PvP Coinflip split of the pot is:", options: ["100% platform", "85% winner / 10% charity / 5% platform", "50% miner fee"], correctIndex: 1 },
];

export function schoolTriviaQuestions(): TriviaQuestion[] {
  return SKY_SCHOOL_QUIZZES.flatMap((quiz) =>
    quiz.questions.map((question) => ({
      id: `school-${question.id}`,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      topic: "school" as const,
    })),
  );
}

export function triviaQuestionPool(): TriviaQuestion[] {
  return [...TRIVIA_BLITZ_QUESTIONS, ...schoolTriviaQuestions()];
}

export function pickTriviaSprint(seedRoll: number, count = 5) {
  const pool = triviaQuestionPool();
  const picked: TriviaQuestion[] = [];
  let cursor = seedRoll >>> 0;
  while (picked.length < count && pool.length > 0) {
    cursor = (Math.imul(cursor, 1664525) + 1013904223) >>> 0;
    const index = cursor % pool.length;
    picked.push(pool.splice(index, 1)[0]!);
  }
  return picked;
}

export function publicTriviaQuestion(question: TriviaQuestion) {
  return { id: question.id, prompt: question.prompt, options: question.options, topic: question.topic };
}

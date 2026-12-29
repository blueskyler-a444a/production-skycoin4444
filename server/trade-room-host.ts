import {
  TRADE_ROOM_DISCLAIMER,
  TRADE_ROOM_HOST_NAME,
  looksLikePersonalizedAdvice,
  withHostDisclaimer,
  type TradeQuote,
} from "@shared/trade-room";
import { invokeLLM } from "./_core/llm";
import { isLlmConfigured } from "./_core/llm-config";

export type HostLine = {
  id: string;
  text: string;
  caption: string;
  createdAt: number;
  nextAt: number;
  source: "llm" | "fallback";
  reason: "pace" | "move" | "trade" | "question" | "lesson" | "news" | "report";
};

const COMMENTARY_MIN_MS = 30_000;
const COMMENTARY_MAX_MS = 90_000;
const QUESTION_GAP_MS = 8_000;
const GLOBAL_LLM_GAP_MS = 12_000;

let current: HostLine | null = null;
let lastLlmAt = 0;
let lastMoveKey = "";
const questionAt = new Map<string, number>();

const FALLBACKS = [
  "Tape's a little jumpy. I'm just calling what the paper board is doing.",
  "Volume's waking up on the majors. Still paper, still practice.",
  "DOGE and TRUMP are doing meme-coin things. Fun to watch, not a signal.",
  "SKY444T is the modeled testnet credit on this board, not a live market coin.",
  "If a candle looks loud, breathe. This room is for education and fun.",
];

export function resetTradeRoomHostForTests() {
  current = null;
  lastLlmAt = 0;
  lastMoveKey = "";
  questionAt.clear();
}

function nextPace(now: number) {
  return now + COMMENTARY_MIN_MS + Math.floor(Math.random() * (COMMENTARY_MAX_MS - COMMENTARY_MIN_MS));
}

function fallbackLine(reason: HostLine["reason"], now: number, extra?: string): HostLine {
  const text = withHostDisclaimer(extra || FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)]!);
  return {
    id: `host-${now}`,
    text,
    caption: text,
    createdAt: now,
    nextAt: nextPace(now),
    source: "fallback",
    reason,
  };
}

function marketBrief(quotes: TradeQuote[]): string {
  return quotes
    .map((quote) => `${quote.symbol} ${quote.price ?? "n/a"} (${quote.change24h ?? "n/a"}%)`)
    .join("; ");
}

function biggestMove(quotes: TradeQuote[]): TradeQuote | null {
  return [...quotes]
    .filter((quote) => quote.change24h != null && !quote.modeled)
    .sort((a, b) => Math.abs(b.change24h ?? 0) - Math.abs(a.change24h ?? 0))[0] ?? null;
}

async function generateLine(prompt: string, reason: HostLine["reason"], now: number): Promise<HostLine> {
  if (!isLlmConfigured() || now - lastLlmAt < GLOBAL_LLM_GAP_MS) {
    return fallbackLine(reason, now);
  }
  try {
    lastLlmAt = now;
    const response = await invokeLLM({
      maxTokens: 120,
      messages: [
        {
          role: "system",
          content: [
            `You are ${TRADE_ROOM_HOST_NAME}, a casual live host in a paper-trading room.`,
            "Speak like a relaxed friend on a desk, 1-2 short sentences.",
            "Never give personalized financial advice.",
            "Never tell anyone to buy or sell real assets.",
            "Never promise profits.",
            "SKY444T is a modeled $0 testnet token shown as a $0.44 utility credit.",
            `Always end with a short disclaimer. Room banner: ${TRADE_ROOM_DISCLAIMER}`,
          ].join(" "),
        },
        { role: "user", content: prompt },
      ],
    });
    const raw = String(response.choices?.[0]?.message?.content || "").replace(/\s+/g, " ").trim();
    const safe = looksLikePersonalizedAdvice(raw) || !raw
      ? fallbackLine(reason, now).text
      : withHostDisclaimer(raw.slice(0, 280));
    return {
      id: `host-${now}`,
      text: safe,
      caption: safe,
      createdAt: now,
      nextAt: nextPace(now),
      source: "llm",
      reason,
    };
  } catch {
    return fallbackLine(reason, now);
  }
}

export async function getSharedHostCommentary(quotes: TradeQuote[], now = Date.now()): Promise<HostLine> {
  const mover = biggestMove(quotes);
  const moveKey = mover ? `${mover.symbol}:${Math.round((mover.change24h ?? 0) * 10)}` : "";
  const bigMove = mover && Math.abs(mover.change24h ?? 0) >= 4 && moveKey !== lastMoveKey;
  if (current && now < current.nextAt && !bigMove) return current;
  if (bigMove && mover) {
    lastMoveKey = moveKey;
    current = await generateLine(
      `React casually to a big paper-board move. ${mover.symbol} is ${mover.change24h}% on the day. Quotes: ${marketBrief(quotes)}. Do not tell anyone to trade.`,
      "move",
      now,
    );
    return current;
  }
  current = await generateLine(
    `Give casual live commentary for a paper trading room. Quotes: ${marketBrief(quotes)}. Mention that this is paper only.`,
    "pace",
    now,
  );
  return current;
}

export async function reactToRoomTrade(input: { handle: string; symbol: string; side: string; quotes: TradeQuote[] }, now = Date.now()): Promise<HostLine> {
  current = await generateLine(
    `${input.handle} just placed a PAPER ${input.side} on ${input.symbol}. React like a host, keep it light, remind the room it is paper. Quotes: ${marketBrief(input.quotes)}.`,
    "trade",
    now,
  );
  return current;
}

export async function answerHostQuestion(input: { visitorId: string; question: string; quotes: TradeQuote[] }, now = Date.now()): Promise<HostLine> {
  const last = questionAt.get(input.visitorId) ?? 0;
  if (now - last < QUESTION_GAP_MS) {
    return fallbackLine("question", now, "Give me a second, then ask again. Paper room, slow is fine.");
  }
  questionAt.set(input.visitorId, now);
  const askedAdvice = /should i|what should i buy|invest|financial advice/i.test(input.question);
  if (askedAdvice) {
    const text = withHostDisclaimer("I can't tell you what to buy or sell. I can explain how this paper board works.");
    return { id: `host-${now}`, text, caption: text, createdAt: now, nextAt: current?.nextAt ?? nextPace(now), source: "fallback", reason: "question" };
  }
  return generateLine(
    `A visitor asked: ${input.question.slice(0, 280)}. Answer casually using these paper-room quotes: ${marketBrief(input.quotes)}. If they want advice, refuse and explain the paper rules.`,
    "question",
    now,
  );
}

export function peekHostCommentary(): HostLine | null {
  return current;
}

export async function explainTradingTopic(input: {
  topic: string;
  visitorId: string;
  quotes: TradeQuote[];
  news: Array<{ title: string; source: string }>;
  flags: Array<{ symbol: string; note: string }>;
}, now = Date.now()): Promise<HostLine> {
  const askedAdvice = /should i|what should i buy|invest|financial advice|will it go/i.test(input.topic);
  if (askedAdvice) {
    const text = withHostDisclaimer("I can't tell you what to buy or sell, and I won't present a prediction as fact. I can explain an indicator or recap a headline.");
    return { id: `host-${now}`, text, caption: text, createdAt: now, nextAt: current?.nextAt ?? nextPace(now), source: "fallback", reason: "lesson" };
  }
  const headlines = input.news.slice(0, 4).map((item) => `${item.source}: ${item.title}`).join(" | ");
  const flags = input.flags.map((item) => item.note).join(" ");
  return generateLine(
    `Help as an educational trading assistant. Topic: ${input.topic.slice(0, 280)}. Quotes: ${marketBrief(input.quotes)}. Headlines: ${headlines || "none"}. Tape flags: ${flags || "none"}. Explain indicators, summarize news, or write a short educational report. Never promise profits. Never present predictions as fact.`,
    /news|headline/i.test(input.topic) ? "news" : /report|p&l|performance/i.test(input.topic) ? "report" : "lesson",
    now,
  );
}

import { invokeLLM, type Message, type Tool } from "./_core/llm";
import { isLlmConfigured } from "./_core/llm-config";
import { SKY_SCHOOL_LESSONS } from "@shared/sky-school-catalog";
import { IMPACT_GAMES } from "@shared/ecosystem-impact";
import { getShopSellable, listShopSellables } from "@shared/shop-checkout";
import {
  HOPE_HUB_HELP_PAGES,
  HOPE_HUB_TOOLS,
  blockchainExplainer,
  classifyHopeHubFeature,
  hopeAsksFinancialAdvice,
  hopeHubSystemPrompt,
  sanitizeHopeToolOutput,
  type HopeHubFeature,
  type HopeHubPendingCart,
  type HopeHubProductCard,
  type HopeHubSearchHit,
} from "@shared/hope-hub";
import { defaultHopeFollowUps, polishHopeReply } from "@shared/hope-ai-reply";
import { suggestOnboardingActivity } from "@shared/onboarding-journey";
import { getDb } from "./db";
import { posts } from "../drizzle/schema";
import { desc, eq } from "drizzle-orm";
import {
  actorHasSkyPlus,
  assessHopeHubAbuse,
  consumeHopeHubRateLimit,
  getHopeHubPrefs,
  isHopeHubBlocked,
  recordHopeHubUsage,
  saveHopeHubTurn,
} from "./hope-hub-store";
import { getOnboardingState } from "./onboarding-store";

export type HopeHubTurnResult = {
  message: string;
  followUpPrompts: string[];
  feature: HopeHubFeature;
  searchResults: HopeHubSearchHit[];
  products: HopeHubProductCard[];
  pendingCart: HopeHubPendingCart | null;
  fallback: boolean;
  error?: string;
};

function includesQuery(haystack: string, query: string) {
  return haystack.toLowerCase().includes(query.toLowerCase());
}

export async function searchEcosystem(query: string): Promise<HopeHubSearchHit[]> {
  const q = query.trim();
  if (!q) return [];
  const hits: HopeHubSearchHit[] = [];
  for (const lesson of SKY_SCHOOL_LESSONS) {
    if (includesQuery(`${lesson.title} ${lesson.summary} ${lesson.body.join(" ")}`, q)) {
      hits.push({
        kind: "lesson",
        id: lesson.id,
        title: lesson.title,
        snippet: lesson.summary,
        href: `/sky-school/lesson/${lesson.id}`,
      });
    }
  }
  for (const product of listShopSellables()) {
    if (includesQuery(`${product.title} ${product.description} ${product.category} ${product.sku}`, q)) {
      hits.push({
        kind: "product",
        id: product.sku,
        title: product.title,
        snippet: product.description.slice(0, 140),
        href: `/shop/product/${product.sku}`,
      });
    }
  }
  for (const game of IMPACT_GAMES) {
    const label = `${game.title} ${game.summary}`;
    if (includesQuery(label, q)) {
      hits.push({
        kind: "game",
        id: game.id,
        title: game.title,
        snippet: game.summary,
        href: game.href,
      });
    }
  }
  for (const page of HOPE_HUB_HELP_PAGES) {
    if (includesQuery(`${page.title} ${page.snippet}`, q)) {
      hits.push({ kind: "help", id: page.id, title: page.title, snippet: page.snippet, href: page.href });
    }
  }
  try {
    const db = await getDb();
    if (db) {
      const rows = await db.select().from(posts).where(eq(posts.visibility, "public")).orderBy(desc(posts.createdAt)).limit(40);
      for (const post of rows) {
        if (includesQuery(post.content ?? "", q)) {
          hits.push({
            kind: "post",
            id: String(post.id),
            title: (post.content ?? "Post").slice(0, 72),
            snippet: (post.content ?? "").slice(0, 140),
            href: "/social",
          });
        }
      }
    }
  } catch {
    // Search still returns catalog hits when the feed table is unavailable.
  }
  return hits.slice(0, 12);
}

function productCards(query?: string, category?: string): HopeHubProductCard[] {
  return listShopSellables()
    .filter((item) => {
      if (category && item.category !== category) return false;
      if (query && !includesQuery(`${item.title} ${item.description} ${item.sku} ${item.category}`, query)) return false;
      return true;
    })
    .slice(0, 8)
    .map((item) => ({
      sku: item.sku,
      title: item.title,
      category: item.category,
      priceCents: item.retailPriceCents,
      href: `/shop/product/${item.sku}`,
    }));
}

async function recommendForActor(actorKey: string, userId?: number | null) {
  const state = await getOnboardingState({ actorKey, userId });
  const activity = suggestOnboardingActivity(state.interests);
  const lesson = SKY_SCHOOL_LESSONS[0];
  return {
    interests: state.interests,
    next: activity,
    lesson: lesson ? { id: lesson.id, title: lesson.title, href: `/sky-school/lesson/${lesson.id}` } : null,
  };
}

export async function executeHopeHubTool(
  name: string,
  args: Record<string, unknown>,
  actor: { actorKey: string; userId?: number | null },
): Promise<{ output: unknown; searchResults?: HopeHubSearchHit[]; products?: HopeHubProductCard[]; pendingCart?: HopeHubPendingCart | null }> {
  if (name === "search_ecosystem") {
    const searchResults = await searchEcosystem(String(args.query ?? ""));
    return { output: searchResults, searchResults };
  }
  if (name === "marketplace_find") {
    const products = productCards(String(args.query ?? ""), args.category ? String(args.category) : undefined);
    return { output: products, products };
  }
  if (name === "marketplace_compare") {
    const skus = Array.isArray(args.skus) ? args.skus.map(String) : [];
    const products = skus.map((sku) => getShopSellable(sku)).filter(Boolean).map((item) => ({
      sku: item!.sku,
      title: item!.title,
      category: item!.category,
      priceCents: item!.retailPriceCents,
      href: `/shop/product/${item!.sku}`,
    }));
    return { output: products, products };
  }
  if (name === "marketplace_propose_cart") {
    const sku = String(args.sku ?? "");
    const product = getShopSellable(sku);
    if (!product) return { output: { error: "Unknown SKU" }, pendingCart: null };
    const pendingCart = {
      sku: product.sku,
      title: product.title,
      quantity: Math.max(1, Math.min(10, Number(args.quantity ?? 1) || 1)),
      priceCents: product.retailPriceCents,
    };
    return {
      output: { ...pendingCart, requiresConfirmation: true, message: "Ask the user to confirm before adding this item." },
      pendingCart,
    };
  }
  if (name === "explain_blockchain") {
    return { output: blockchainExplainer(String(args.topic ?? "blockchain")) };
  }
  if (name === "recommend_for_user") {
    return { output: await recommendForActor(actor.actorKey, actor.userId) };
  }
  return { output: { error: `Unknown tool ${name}` } };
}

function fallbackFromTools(input: {
  text: string;
  searchResults: HopeHubSearchHit[];
  products: HopeHubProductCard[];
}): HopeHubTurnResult {
  const feature = classifyHopeHubFeature(input.text);
  if (hopeAsksFinancialAdvice(input.text)) {
    return {
      message: "I can explain how a ledger or ticker works, but I will not give personalized financial advice.",
      followUpPrompts: defaultHopeFollowUps("companion"),
      feature: "blockchain",
      searchResults: [],
      products: [],
      pendingCart: null,
      fallback: true,
    };
  }
  if (input.searchResults.length > 0) {
    return {
      message: `I found ${input.searchResults.length} matches across the site. Open one, or ask me to narrow it down.`,
      followUpPrompts: ["Show shop matches", "Find a lesson", "What next?"],
      feature,
      searchResults: input.searchResults,
      products: input.products,
      pendingCart: null,
      fallback: true,
    };
  }
  if (feature === "blockchain") {
    const explained = blockchainExplainer(input.text);
    return {
      message: explained.body,
      followUpPrompts: ["What is a wallet?", "Explain SKY444T", "Search lessons"],
      feature,
      searchResults: [],
      products: [],
      pendingCart: null,
      fallback: true,
    };
  }
  return {
    message: "HOPE is in fallback mode right now. I can still search lessons, posts, products, games, and help pages.",
    followUpPrompts: ["Search the site", "Find a product", "Open Sky School"],
    feature,
    searchResults: input.searchResults,
    products: input.products,
    pendingCart: null,
    fallback: true,
  };
}

export async function runHopeHubTurn(input: {
  actorKey: string;
  userId?: number | null;
  signedIn: boolean;
  messageText: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<HopeHubTurnResult> {
  const abuse = assessHopeHubAbuse(input.messageText);
  if (abuse.blocked) {
    return {
      message: abuse.reason ?? "That message was blocked.",
      followUpPrompts: defaultHopeFollowUps("companion"),
      feature: "chat",
      searchResults: [],
      products: [],
      pendingCart: null,
      fallback: true,
      error: abuse.reason,
    };
  }
  const blocked = await isHopeHubBlocked(input.actorKey, input.messageText);
  if (blocked.blocked) {
    return {
      message: blocked.reason ?? "This HOPE session is blocked.",
      followUpPrompts: ["Open help", "Go to dashboard"],
      feature: "chat",
      searchResults: [],
      products: [],
      pendingCart: null,
      fallback: true,
      error: blocked.reason,
    };
  }
  const plus = await actorHasSkyPlus(input.userId);
  const rate = await consumeHopeHubRateLimit({ actorKey: input.actorKey, signedIn: input.signedIn, plus });
  if (!rate.allowed) {
    return {
      message: rate.reason ?? "HOPE is rate limited right now.",
      followUpPrompts: ["Open dashboard", "Browse Sky School"],
      feature: "chat",
      searchResults: [],
      products: [],
      pendingCart: null,
      fallback: true,
      error: rate.reason,
    };
  }

  const feature = classifyHopeHubFeature(input.messageText);
  let searchResults: HopeHubSearchHit[] = [];
  let products: HopeHubProductCard[] = [];
  let pendingCart: HopeHubPendingCart | null = null;

  if (feature === "search" || /search|find|lesson|help/i.test(input.messageText)) {
    searchResults = await searchEcosystem(input.messageText.replace(/^(search|find)\s+/i, ""));
  }
  if (feature === "marketplace") {
    products = productCards(input.messageText);
  }

  if (hopeAsksFinancialAdvice(input.messageText)) {
    const result = fallbackFromTools({ text: input.messageText, searchResults, products });
    await recordHopeHubUsage({ actorKey: input.actorKey, feature: "blockchain", tokensIn: 0, tokensOut: 0 });
    await saveHopeHubTurn({ actorKey: input.actorKey, userText: input.messageText, assistantText: result.message });
    return result;
  }

  if (!isLlmConfigured()) {
    const result = fallbackFromTools({ text: input.messageText, searchResults, products });
    await recordHopeHubUsage({ actorKey: input.actorKey, feature, tokensIn: 0, tokensOut: 0 });
    await saveHopeHubTurn({ actorKey: input.actorKey, userText: input.messageText, assistantText: result.message });
    return result;
  }

  const messages: Message[] = [
    { role: "system", content: hopeHubSystemPrompt() },
    ...(input.history ?? []).slice(-8).map((row) => ({ role: row.role, content: row.content })),
    { role: "user", content: input.messageText },
  ];

  try {
    const first = await invokeLLM({
      messages,
      tools: HOPE_HUB_TOOLS as unknown as Tool[],
      toolChoice: "auto",
      maxTokens: 480,
    });
    const toolCalls = first.choices?.[0]?.message?.tool_calls ?? [];
    let tokensIn = first.usage?.prompt_tokens ?? 0;
    let tokensOut = first.usage?.completion_tokens ?? 0;
    if (toolCalls.length > 0) {
      messages.push({
        role: "assistant",
        content: typeof first.choices[0]?.message?.content === "string" ? first.choices[0].message.content : "",
      });
      for (const call of toolCalls.slice(0, 4)) {
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
        } catch {
          args = {};
        }
        const executed = await executeHopeHubTool(call.function.name, args, { actorKey: input.actorKey, userId: input.userId });
        if (executed.searchResults) searchResults = executed.searchResults;
        if (executed.products) products = executed.products;
        if (executed.pendingCart) pendingCart = executed.pendingCart;
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: sanitizeHopeToolOutput(executed.output),
        });
      }
      const second = await invokeLLM({ messages, maxTokens: 360 });
      tokensIn += second.usage?.prompt_tokens ?? 0;
      tokensOut += second.usage?.completion_tokens ?? 0;
      const raw = typeof second.choices?.[0]?.message?.content === "string"
        ? second.choices[0].message.content
        : "I checked the site. What should we open next?";
      const polished = polishHopeReply(raw, "companion");
      await recordHopeHubUsage({ actorKey: input.actorKey, feature, tokensIn, tokensOut });
      await saveHopeHubTurn({ actorKey: input.actorKey, userText: input.messageText, assistantText: polished.message });
      return {
        message: polished.message,
        followUpPrompts: polished.followUpPrompts.slice(0, 3),
        feature,
        searchResults,
        products,
        pendingCart,
        fallback: false,
      };
    }
    const raw = typeof first.choices?.[0]?.message?.content === "string"
      ? first.choices[0].message.content
      : "I'm here. What should we look up?";
    const polished = polishHopeReply(raw, "companion");
    await recordHopeHubUsage({ actorKey: input.actorKey, feature, tokensIn, tokensOut });
    await saveHopeHubTurn({ actorKey: input.actorKey, userText: input.messageText, assistantText: polished.message });
    return {
      message: polished.message,
      followUpPrompts: polished.followUpPrompts.slice(0, 3),
      feature,
      searchResults,
      products,
      pendingCart,
      fallback: false,
    };
  } catch {
    const result = fallbackFromTools({ text: input.messageText, searchResults, products });
    await recordHopeHubUsage({ actorKey: input.actorKey, feature, tokensIn: 0, tokensOut: 0 });
    await saveHopeHubTurn({ actorKey: input.actorKey, userText: input.messageText, assistantText: result.message });
    return result;
  }
}

export async function hopeHubHistoryEnabled(actorKey: string) {
  return getHopeHubPrefs(actorKey);
}

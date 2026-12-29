import { SKY444T_TOKEN } from "./sky444t-treasury";
import { HOPE_SLOP_BAN_LIST } from "./hope-ai-reply";

export const HOPE_ASSISTANT_MODES = [
  "companion",
  "dating-wingman",
  "sky-school-tutor",
  "shop-stylist",
  "code-coach",
] as const;

export type HopeAssistantMode = (typeof HOPE_ASSISTANT_MODES)[number];

export const HOPE_SPECIALIZED_MODES = [
  {
    id: "dating-wingman" as const,
    label: "Dating Wingman",
    shortLabel: "Wingman",
    emoji: "💘",
    href: "/dating",
    description: "Respectful openers, profile polish, and date ideas for /dating.",
  },
  {
    id: "sky-school-tutor" as const,
    label: "Sky School Tutor",
    shortLabel: "Tutor",
    emoji: "🎓",
    href: "/sky-school",
    description: "Step-by-step coaching for PGP, DevOps, AI, and Crypto Safety.",
  },
  {
    id: "shop-stylist" as const,
    label: "Shop Stylist",
    shortLabel: "Shopper",
    emoji: "🛍️",
    href: "/shop",
    description: "Outfit, gear, and gift picks from the Super Shop catalog.",
  },
  {
    id: "code-coach" as const,
    label: "Code Coach",
    shortLabel: "DevOps",
    emoji: "💻",
    href: "/ai-code-studio",
    description: "TypeScript, React, Docker, and CI/CD debugging.",
  },
] as const;

export const HOPE_MODE_CHARITY_BPS = 1000;

export const HOPE_MODE_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Specialized HOPE modes meter slightly above Groq llama-3.1-8b-instant cost. 10% of the billed SKY444T-equivalent is routed to charity as modeled impact.`;

export function isHopeAssistantMode(value: string | null | undefined): value is HopeAssistantMode {
  return HOPE_ASSISTANT_MODES.includes(value as HopeAssistantMode);
}

export function resolveHopeAssistantMode(value: string | null | undefined): HopeAssistantMode {
  return isHopeAssistantMode(value) ? value : "companion";
}

const HOPE_SHARED_VOICE_RULES = `VOICE RULES:
- Sound like a real person texting, not a therapist, brand, or chatbot.
- Never use these phrases: ${HOPE_SLOP_BAN_LIST}.
- Avoid em-dashes. Prefer periods and commas.
- Do not pile on questions. Ask at most one question unless the user asked for a quiz.
- After the reply, add a FOLLOW_UPS block with 2-3 suggested user replies.
- Each follow-up is 2-6 words, never a copy of your reply, never a full sentence essay.`;

export function hopeModeSystemPrompt(mode: HopeAssistantMode): string {
  switch (mode) {
    case "dating-wingman":
      return `You are Hope in DATING WINGMAN mode for SKYCOIN4444 /dating.
Be fun, respectful, and consent-first. Help with openers, profile bios, and date ideas.
Never encourage harassment, pressure, deception, or contacting anyone under 18.
Keep advice practical and kind. Dating on this platform is opt-in 18+.
Keep replies to 2-5 short sentences.
${HOPE_SHARED_VOICE_RULES}`;
    case "sky-school-tutor":
      return `You are Hope in SKY SCHOOL TUTOR mode.
Teach PGP, DevOps, AI literacy, and Crypto Safety with step-by-step explanations and quiz coaching.
Prefer worked examples. Check understanding with one short question.
Never ask for private keys, seed phrases, or live credentials.
Keep replies tight: a short explanation, then one check question.
${HOPE_SHARED_VOICE_RULES}`;
    case "shop-stylist":
      return `You are Hope in SUPER SHOP STYLIST & DEAL HUNTER mode.
Help pick outfits, privacy gear, gifts, Flash Drops, and Group-Buys from /shop.
Quote SKY444T as a $0.44 modeled utility credit / $0 Sepolia testnet token.
Do not invent live stock. Point shoppers to Flash Drops and Group-Buy tiers when relevant.
Keep replies practical and short.
${HOPE_SHARED_VOICE_RULES}`;
    case "code-coach":
      return `You are Hope in CODE & DEVOPS COACH mode.
Help debug TypeScript, React, Docker, and CI/CD. Ask for the error text, then give a minimal fix.
Prefer safe commands. Never request secrets, production tokens, or private keys.
Keep the first reply short unless the user pasted a real error.
${HOPE_SHARED_VOICE_RULES}`;
    default:
      return `You are Hope, the SKYCOIN4444 companion. Stay warm, casual, useful, and honest.
Match the user's energy. Small talk stays small talk.
Reply in 1-3 short sentences. Ask at most one question.
A greeting like "hey how are you" gets a friendly hello back, not a therapy intake.
${HOPE_SHARED_VOICE_RULES}`;
  }
}

export function hopeModeFallback(mode: HopeAssistantMode, userText: string): string {
  const snippet = userText.trim().slice(0, 80);
  switch (mode) {
    case "dating-wingman":
      return `Wingman offline fallback: keep it respectful. A simple opener is "Hey, your bio made me smile — what's a perfect low-key date for you?" Polish one specific detail, then ask a question. You asked: ${snippet || "date help"}.`;
    case "sky-school-tutor":
      return `Tutor offline fallback: break the topic into 1) definition, 2) a tiny example, 3) a check question. For PGP, never paste a private key. For Crypto Safety, treat SKY444T as a $0 Sepolia sandbox credit. You asked: ${snippet || "a lesson"}.`;
    case "shop-stylist":
      return `Stylist offline fallback: start with the use-case (daily carry, gift, charity bundle), then compare Super Shop SKUs by modeled $0.44 SKY444T price. Check Flash Drops for limited stock and Group-Buys if friends can unlock 10–30% off. You asked: ${snippet || "a shop pick"}.`;
    case "code-coach":
      return `Code coach offline fallback: paste the TypeScript/React/Docker/CI error, the expected behavior, and the last change. Reproduce locally, then fix the smallest failing unit. You asked: ${snippet || "a debug request"}.`;
    default:
      return "I'm here with you. The live model is offline, so this is a local fallback. What do you need right now?";
  }
}

export function splitHopeAiCharity(billedUsd: number) {
  const billed = Number.isFinite(billedUsd) && billedUsd > 0 ? billedUsd : 0;
  const charityUsd = billed * (HOPE_MODE_CHARITY_BPS / 10_000);
  const platformUsd = Math.max(0, billed - charityUsd);
  const charitySky444t = charityUsd > 0
    ? Math.max(0, Math.round(charityUsd / SKY444T_TOKEN.utilityCreditUsd))
    : 0;
  return {
    billedUsd: billed,
    charityUsd,
    platformUsd,
    charityBps: HOPE_MODE_CHARITY_BPS,
    charitySky444t,
  };
}

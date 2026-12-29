import { checkPriceAlerts, pollOpenMemePayments } from "./meme-coin-store";
import { getMemeTicker } from "./meme-coin-prices";
import { publishMemeCoinReaction } from "./services/skyPulseStore";

let timer: NodeJS.Timeout | null = null;
const lastMovePost = new Map<string, number>();

async function maybePulseMoves() {
  const ticker = await getMemeTicker();
  for (const quote of ticker.quotes) {
    if (quote.id === "sky444t" || quote.change24h == null || quote.priceUsd == null) continue;
    if (Math.abs(quote.change24h) < 8) continue;
    const last = lastMovePost.get(quote.id) ?? 0;
    if (Date.now() - last < 8 * 60 * 60 * 1000) continue;
    const posted = await publishMemeCoinReaction({
      coin: quote.symbol,
      change24h: quote.change24h,
      priceUsd: quote.priceUsd,
    });
    if (posted.success) lastMovePost.set(quote.id, Date.now());
  }
}

export function startMemeCoinScheduler() {
  if (timer || process.env.MEME_COIN_SCHEDULER === "0" || process.env.NODE_ENV === "test") return;
  const tick = () => {
    void pollOpenMemePayments().catch(() => undefined);
    void checkPriceAlerts().catch(() => undefined);
    void maybePulseMoves().catch(() => undefined);
  };
  timer = setInterval(tick, 30_000);
  timer.unref?.();
  tick();
}

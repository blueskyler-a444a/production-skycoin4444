import { useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MEME_COINS, formatMemeChange, formatMemeUsd } from "@shared/meme-coins";
import { MemeCoinDisclaimer } from "@/components/MemeCoinDisclaimer";
import { toast } from "sonner";

function Chart({ points }: { points: Array<{ t: number; price: number }> }) {
  const path = useMemo(() => {
    if (points.length < 2) return "";
    const prices = points.map((point) => point.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || 1;
    return points.map((point, index) => {
      const x = (index / (points.length - 1)) * 640;
      const y = 180 - ((point.price - min) / span) * 150;
      return `${index === 0 ? "M" : "L"}${x},${y}`;
    }).join(" ");
  }, [points]);
  return (
    <svg viewBox="0 0 640 200" className="h-52 w-full rounded-2xl border border-white/10 bg-black/40" data-testid="meme-coin-chart">
      <path d={path} fill="none" stroke="#fbbf24" strokeWidth="2.4" />
    </svg>
  );
}

export default function CoinMarket() {
  const [, dogeParams] = useRoute("/coins/doge");
  const coin = dogeParams ? "doge" : "trump";
  const [range, setRange] = useState<"1" | "7" | "30">("1");
  const snapshot = trpc.memeCoins.snapshot.useQuery({ coin, range }, { refetchInterval: 30_000 });
  const { isAuthenticated } = useAuth();
  const [target, setTarget] = useState("");
  const [direction, setDirection] = useState<"above" | "below">("above");
  const createAlert = trpc.memeCoins.createAlert.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Price alert saved. You will get an activity notice and email if a mailbox is on file.");
    },
  });
  const data = snapshot.data;
  const up = (data?.change24h ?? 0) >= 0;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24 text-white">
      <div className="container mx-auto max-w-3xl space-y-5 px-4 py-8">
        <p className="font-mono text-[11px] tracking-[0.28em] text-amber-300">MEME COIN DESK</p>
        <h1 className="text-3xl font-black sm:text-4xl">{coin === "doge" ? "Dogecoin" : "TRUMP"}</h1>
        <p className="text-sm text-zinc-400">
          Live public-market snapshot for community context. {coin === "trump" ? "Official Solana mint 6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN." : "Dogecoin chain quotes."}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 p-4">
            <p className="text-xs text-zinc-500">Price</p>
            <p className="font-mono text-2xl">{formatMemeUsd(data?.priceUsd)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <p className="text-xs text-zinc-500">24h change</p>
            <p className={`font-mono text-2xl ${up ? "text-emerald-300" : "text-rose-300"}`}>{formatMemeChange(data?.change24h)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <p className="text-xs text-zinc-500">Sparkline</p>
            <Chart points={(data?.sparkline ?? []).map((price, index) => ({ t: index, price }))} />
          </div>
        </div>
        <div className="flex gap-2">
          {(["1", "7", "30"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setRange(item)} className={`rounded-full px-3 py-1 font-mono text-xs ${range === item ? "bg-amber-300 text-black" : "border border-white/10"}`}>
              {item}D
            </button>
          ))}
        </div>
        <Chart points={data?.chart ?? []} />
        <p className="text-xs text-zinc-500">{data?.attribution}</p>
        {MEME_COINS[coin].cmcUrl ? (
          <a href={MEME_COINS[coin].cmcUrl} target="_blank" rel="noreferrer" className="inline-flex text-sm text-cyan-300 underline">
            View on CoinMarketCap
          </a>
        ) : null}
        <MemeCoinDisclaimer />
        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="font-semibold">Price alert</h2>
          <p className="mt-1 text-xs text-zinc-400">Notifies /activity and email through the existing mail helper. Informational only.</p>
          {isAuthenticated ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <select value={direction} onChange={(event) => setDirection(event.target.value as "above" | "below")} className="rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm">
                <option value="above">Above</option>
                <option value="below">Below</option>
              </select>
              <Input value={target} onChange={(event) => setTarget(event.target.value)} placeholder="USD target" className="w-36 bg-black/40" />
              <Button onClick={() => createAlert.mutate({ coin, direction, targetUsd: Number(target) })}>Save alert</Button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">Sign in to set a price alert. <Link href="/login" className="text-cyan-300 underline">Open login</Link></p>
          )}
        </section>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/coins/doge" className="rounded-full border border-white/10 px-3 py-1">DOGE</Link>
          <Link href="/coins/trump" className="rounded-full border border-white/10 px-3 py-1">TRUMP</Link>
          <Link href="/leaderboards" className="rounded-full border border-white/10 px-3 py-1">Meme tip board</Link>
        </div>
      </div>
    </div>
  );
}

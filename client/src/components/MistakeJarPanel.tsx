import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { COMMUNITY_CAUSES, GOOD_KARMA_DISCLAIMER, MISTAKE_JAR_AMOUNTS } from "@shared/good-karma";
import { getLoginUrl } from "@/const";
import { emitRewardBurst } from "@/lib/rewardFx";

export function MistakeJarPanel() {
  const { isAuthenticated } = useAuth();
  const wall = trpc.charity.mistakeJar.useQuery({ limit: 24 }, { refetchInterval: 8000 });
  const [amount, setAmount] = useState<(typeof MISTAKE_JAR_AMOUNTS)[number]>(5);
  const [causeId, setCauseId] = useState<(typeof COMMUNITY_CAUSES)[number]["id"]>(COMMUNITY_CAUSES[0].id);
  const [confession, setConfession] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [dropping, setDropping] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);

  const drop = trpc.charity.dropMistakeJar.useMutation({
    onSuccess: (result) => {
      setDropping(false);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      const karma = result.receipt.karmaAwarded;
      setReceipt(`Receipt · ${result.receipt.amount}+${result.receipt.extra} SKY444T · +${karma} karma · ${result.receipt.impact.mealsFunded} modeled meals`);
      toast.success(`Coin dropped · +${karma} Good Karma`);
      emitRewardBurst({ sky444t: result.receipt.amount, label: `+${karma} Karma` });
      setConfession("");
      wall.refetch();
    },
    onError: (error) => {
      setDropping(false);
      toast.error(error.message);
    },
  });
  const cheer = trpc.charity.cheerMistakeJar.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Forgiven / Respect +1");
        wall.refetch();
      }
    },
  });
  const match = trpc.charity.matchMistakeJar.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("You matched their jar");
        wall.refetch();
      }
    },
  });

  return (
    <section className="space-y-4" data-testid="mistake-jar">
      <div className="mistake-jar-card relative overflow-hidden rounded-2xl border border-amber-300/25 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] text-amber-300">THE MISTAKE JAR</p>
            <h2 className="mt-1 text-2xl font-black text-white">Toss a coin. Keep the lesson.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">
              Rough edges happen. Drop 1, 5, 25, or 100 sandbox SKY444T, leave an optional honest note, and turn the moment into modeled community impact.
            </p>
          </div>
          <div className={`mistake-jar-pot ${dropping ? "is-dropping" : ""}`} aria-hidden="true">
            <span className="mistake-coin" />
            JAR
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {MISTAKE_JAR_AMOUNTS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setAmount(value)}
              className={`rounded-full px-3 py-1.5 font-mono text-xs ${amount === value ? "bg-amber-300 text-[#07090d]" : "border border-white/10 text-zinc-300"}`}
            >
              {value} SKY444T
            </button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <select
            value={causeId}
            onChange={(event) => setCauseId(event.target.value as typeof causeId)}
            className="rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
          >
            {COMMUNITY_CAUSES.map((cause) => (
              <option key={cause.id} value={cause.id}>{cause.name}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
            Post anonymously
          </label>
        </div>
        <Textarea
          value={confession}
          onChange={(event) => setConfession(event.target.value.slice(0, 280))}
          placeholder='Optional note, e.g. "Stayed up gaming until 4 AM — putting 5 coins in the jar for youth mental health"'
          className="mt-3 border-white/10 bg-white/5 text-white"
        />
        <p className="mt-2 text-[11px] leading-5 text-zinc-500">{GOOD_KARMA_DISCLAIMER}</p>
        {!isAuthenticated ? (
          <a href={getLoginUrl()}><Button className="mt-3 w-full sm:w-auto">Sign in with PGP to toss a coin</Button></a>
        ) : (
          <Button
            className="mt-3 w-full bg-amber-300 text-[#07090d] hover:bg-amber-200 sm:w-auto"
            disabled={drop.isPending}
            onClick={() => {
              setDropping(true);
              drop.mutate({ amount, causeId, confession: confession || undefined, anonymous });
            }}
          >
            {drop.isPending ? "Dropping…" : `Toss ${amount} into the jar`}
          </Button>
        )}
        {receipt && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-100" data-testid="mistake-jar-receipt">
            <span>{receipt}</span>
            <button
              type="button"
              className="rounded-full border border-emerald-300/40 px-2 py-0.5 text-xs"
              onClick={() => {
                void navigator.clipboard.writeText(receipt);
                toast.success("Impact receipt copied");
              }}
            >
              Share receipt
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3" data-testid="mistake-jar-wall">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">Live community wall</h3>
          <p className="font-mono text-xs text-amber-200">{wall.data?.potSky444t ?? 0} SKY444T in view</p>
        </div>
        {(wall.data?.drops ?? []).length === 0 && (
          <p className="rounded-xl border border-white/10 p-4 text-sm text-zinc-400">The jar is quiet. Be the first to turn a rough hour into a coin drop.</p>
        )}
        {(wall.data?.drops ?? []).map((card) => (
          <article key={card.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-sm text-amber-200">{card.displayName} · {card.amount} SKY444T</p>
              <p className="text-[11px] text-zinc-500">{COMMUNITY_CAUSES.find((cause) => cause.id === card.causeId)?.name ?? card.causeId}</p>
            </div>
            {card.confession && <p className="mt-2 text-sm leading-6 text-zinc-200">{card.confession}</p>}
            <p className="mt-2 font-mono text-[11px] text-zinc-500">Respect {card.cheerCount} · Matches {card.matchCount} · +{card.matchedSky444t} matched</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={!isAuthenticated || cheer.isPending} onClick={() => cheer.mutate({ dropId: card.id })}>
                Forgiven / Respect +1
              </Button>
              <Button size="sm" className="bg-rose-400/90 text-[#07090d]" disabled={!isAuthenticated || match.isPending} onClick={() => match.mutate({ dropId: card.id })}>
                Match Their Jar
              </Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

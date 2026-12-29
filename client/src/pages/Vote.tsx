import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { COMMUNITY_VOTE_CATEGORIES, COMMUNITY_VOTE_DISCLAIMER } from "@shared/community-vote";
import { VoteWalletPanel } from "@/components/VoteWalletPanel";

const CATEGORY_LABEL: Record<string, string> = {
  features: "Features",
  charity: "Charity picks",
  games: "Games",
  events: "Events",
};

function ResultChart({
  options,
}: {
  options: Array<{ label: string; rawPercent: number; weightedPercent: number }>;
}) {
  const data = options.map((option) => ({
    name: option.label,
    weighted: Number(option.weightedPercent.toFixed(1)),
    raw: Number(option.rawPercent.toFixed(1)),
  }));
  return (
    <div className="h-48 w-full" data-testid="vote-results-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} interval={0} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="weighted" fill="#00ff9d" name="Weighted %" />
          <Bar dataKey="raw" fill="#38bdf8" name="Raw %" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Vote() {
  const { isAuthenticated } = useAuth();
  const [archive, setArchive] = useState(false);
  const [category, setCategory] = useState<string>("");
  const hub = trpc.communityVote.hub.useQuery(undefined, { refetchInterval: 8000 });
  const utils = trpc.useUtils();
  const vote = trpc.communityVote.vote.useMutation({
    onSuccess: () => {
      void utils.communityVote.hub.invalidate();
      void utils.communityVote.power.invalidate();
    },
  });
  const propose = trpc.communityVote.propose.useMutation({
    onSuccess: () => {
      setProposalTitle("");
      void utils.communityVote.hub.invalidate();
    },
  });
  const [proposalTitle, setProposalTitle] = useState("");
  const [proposalDescription, setProposalDescription] = useState("");
  const [proposalCategory, setProposalCategory] = useState<(typeof COMMUNITY_VOTE_CATEGORIES)[number]>("features");
  const [proposalOptions, setProposalOptions] = useState("Yes\nNo");

  const polls = useMemo(() => {
    const source = archive ? hub.data?.archive ?? [] : hub.data?.open ?? [];
    return category ? source.filter((poll) => poll.category === category) : source;
  }, [archive, category, hub.data]);

  const power = hub.data?.power;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24 text-white">
      <div className="container mx-auto space-y-6 px-4 py-8">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-emerald-300">COMMUNITY VOTING</p>
          <h1 className="mt-2 text-3xl font-black">Non-binding community polls</h1>
          <p className="mt-2 max-w-3xl text-sm text-white/60">{COMMUNITY_VOTE_DISCLAIMER}</p>
          <p className="mt-2 text-sm">
            <Link href="/vote/formula" className="text-cyan-300 underline">How voting power is calculated</Link>
          </p>
        </div>

        {!isAuthenticated ? <GuestBrowseCta surface="Community Voting" /> : null}

        <section className="grid gap-3" data-testid="skypulse-poll-cards">
          {(hub.data?.cards ?? []).length === 0 ? (
            <p className="text-sm text-white/45">SkyPulse cards appear here when a new poll opens.</p>
          ) : (
            hub.data?.cards.map((card) => (
              <Link key={card.id} href={card.href} className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-200">SkyPulse · community bot card</p>
                <p className="mt-1 font-semibold">{card.title}</p>
                <p className="mt-1 text-sm text-white/60">{card.body}</p>
              </Link>
            ))
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-black/40 p-4" data-testid="your-voting-power">
          <h2 className="font-mono text-sm text-[#00ff9d]">Your voting power</h2>
          {!isAuthenticated ? (
            <p className="mt-2 text-sm text-white/60">Guests can read live results. Sign in to vote.</p>
          ) : (
            <div className="mt-3 grid gap-2 text-sm text-white/80 sm:grid-cols-2">
              <p>Eligible: {power?.eligible ? "yes" : "no"}</p>
              <p>Base: {power?.base ?? 0}</p>
              <p>Token weight: {(power?.tokenWeight ?? 0).toFixed(3)}</p>
              <p>Reputation weight: {(power?.reputationWeight ?? 0).toFixed(3)}</p>
              <p>Uncapped total: {(power?.uncapped ?? 0).toFixed(3)}</p>
              <p>Cap share: {((power?.capShare ?? 0.1) * 100).toFixed(0)}%</p>
              {power?.reason ? <p className="sm:col-span-2 text-amber-200">{power.reason}</p> : null}
              {power?.snapshotLocked ? <p className="sm:col-span-2 text-cyan-200">Weight is locked from your first vote on this poll.</p> : null}
            </div>
          )}
        </section>

        {isAuthenticated ? <VoteWalletPanel /> : null}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={archive ? "outline" : "default"} onClick={() => setArchive(false)}>Open polls</Button>
          <Button size="sm" variant={archive ? "default" : "outline"} onClick={() => setArchive(true)}>Archive</Button>
          <Button size="sm" variant={category === "" ? "default" : "outline"} onClick={() => setCategory("")}>All</Button>
          {COMMUNITY_VOTE_CATEGORIES.map((item) => (
            <Button key={item} size="sm" variant={category === item ? "default" : "outline"} onClick={() => setCategory(item)}>
              {CATEGORY_LABEL[item]}
            </Button>
          ))}
        </div>

        <div className="space-y-4">
          {polls.length === 0 ? (
            <p className="text-sm text-white/50">{archive ? "No closed polls yet." : "No open polls yet."}</p>
          ) : polls.map((poll) => (
            <article key={poll.id} className="rounded-2xl border border-white/10 bg-black/40 p-4" data-testid={`vote-poll-${poll.id}`}>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">{CATEGORY_LABEL[poll.category]} · {poll.status}</p>
              <h2 className="mt-1 text-xl font-bold">{poll.title}</h2>
              <p className="mt-2 text-sm text-white/65">{poll.description}</p>
              <p className="mt-2 text-xs text-white/40">
                {new Date(poll.startsAt).toLocaleString()} → {new Date(poll.endsAt).toLocaleString()}
              </p>
              <div className="mt-3 grid gap-2">
                {poll.options.map((option) => (
                  <button
                    key={option.optionId}
                    type="button"
                    disabled={!isAuthenticated || poll.status !== "open" || vote.isPending}
                    onClick={() => vote.mutate({ pollId: poll.id, optionId: option.optionId })}
                    className={`rounded-xl border px-3 py-2 text-left text-sm ${
                      poll.myOptionId === option.optionId ? "border-[#00ff9d] bg-[#00ff9d]/10" : "border-white/10 bg-white/5"
                    }`}
                  >
                    <span className="font-medium">{option.label}</span>
                    <span className="mt-1 block text-xs text-white/50">
                      Weighted {option.weightedVotes.toFixed(2)} ({option.weightedPercent.toFixed(1)}%) · Raw {option.rawVotes} ({option.rawPercent.toFixed(1)}%)
                    </span>
                  </button>
                ))}
              </div>
              <ResultChart options={poll.options} />
              {vote.error ? <p className="mt-2 text-sm text-amber-200">{vote.error.message}</p> : null}
            </article>
          ))}
        </div>

        {isAuthenticated ? (
          <section className="rounded-2xl border border-white/10 bg-black/40 p-4" data-testid="vote-propose">
            <h2 className="font-mono text-sm text-[#00ff9d]">Propose a poll</h2>
            <p className="mt-1 text-xs text-white/50">Accounts above the reputation threshold can propose a poll for PGP admin approval.</p>
            <div className="mt-3 grid gap-2">
              <Input value={proposalTitle} onChange={(event) => setProposalTitle(event.target.value)} placeholder="Title" className="bg-black/50" />
              <Textarea value={proposalDescription} onChange={(event) => setProposalDescription(event.target.value)} placeholder="Description" className="bg-black/50" />
              <select
                className="rounded-md border border-white/10 bg-black/50 px-3 py-2 text-sm"
                value={proposalCategory}
                onChange={(event) => setProposalCategory(event.target.value as typeof proposalCategory)}
              >
                {COMMUNITY_VOTE_CATEGORIES.map((item) => (
                  <option key={item} value={item}>{CATEGORY_LABEL[item]}</option>
                ))}
              </select>
              <Textarea value={proposalOptions} onChange={(event) => setProposalOptions(event.target.value)} placeholder="One option per line" className="bg-black/50" />
              <Button
                onClick={() => propose.mutate({
                  title: proposalTitle,
                  description: proposalDescription,
                  category: proposalCategory,
                  options: proposalOptions.split("\n").map((line) => line.trim()).filter(Boolean),
                  startsAt: new Date().toISOString(),
                  endsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
                })}
              >
                Submit proposal
              </Button>
              {propose.error ? <p className="text-sm text-amber-200">{propose.error.message}</p> : null}
              {propose.isSuccess ? <p className="text-sm text-emerald-200">Proposal sent for admin review.</p> : null}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

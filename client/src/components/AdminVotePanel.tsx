import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COMMUNITY_VOTE_CATEGORIES } from "@shared/community-vote";

export function AdminVotePanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const hub = trpc.communityVote.hub.useQuery(undefined, { enabled: isAdmin });
  const proposals = trpc.communityVote.adminProposals.useQuery(undefined, { enabled: isAdmin });
  const settings = trpc.communityVote.adminSettings.useQuery(undefined, { enabled: isAdmin });
  const utils = trpc.useUtils();
  const create = trpc.communityVote.adminCreate.useMutation({
    onSuccess: () => {
      void utils.communityVote.hub.invalidate();
    },
  });
  const close = trpc.communityVote.adminClose.useMutation({
    onSuccess: () => void utils.communityVote.hub.invalidate(),
  });
  const review = trpc.communityVote.adminReview.useMutation({
    onSuccess: () => {
      void utils.communityVote.adminProposals.invalidate();
      void utils.communityVote.hub.invalidate();
    },
  });
  const save = trpc.communityVote.adminUpdateSettings.useMutation({
    onSuccess: () => void utils.communityVote.adminSettings.invalidate(),
  });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<(typeof COMMUNITY_VOTE_CATEGORIES)[number]>("features");
  const [options, setOptions] = useState("Ship it\nHold");
  const [capShare, setCapShare] = useState("0.10");
  const [proposalReputation, setProposalReputation] = useState("25");
  const [weightSky, setWeightSky] = useState("1");
  const [weightDoge, setWeightDoge] = useState("1");
  const [weightTrump, setWeightTrump] = useState("1");

  if (!isAdmin) return null;

  return (
    <section className="cyber-card space-y-4 p-5" data-testid="admin-vote-panel">
      <h2 className="font-mono text-sm text-[#00ff9d]">Community voting</h2>
      <p className="text-xs text-zinc-400">PGP admin controls for non-binding polls, the unit-weight table, and the voter cap.</p>
      <div className="grid gap-2">
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Poll title" className="bg-black/50" />
        <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Poll description" className="bg-black/50" />
        <select className="rounded-md border border-white/10 bg-black/50 px-3 py-2 text-sm" value={category} onChange={(event) => setCategory(event.target.value as typeof category)}>
          {COMMUNITY_VOTE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <Textarea value={options} onChange={(event) => setOptions(event.target.value)} placeholder="One option per line" className="bg-black/50" />
        <Button
          size="sm"
          onClick={() => create.mutate({
            title,
            description,
            category,
            options: options.split("\n").map((line) => line.trim()).filter(Boolean),
            startsAt: new Date().toISOString(),
            endsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
          })}
        >
          Create poll
        </Button>
        {create.error ? <p className="text-xs text-amber-200">{create.error.message}</p> : null}
      </div>
      <div className="space-y-2">
        {(hub.data?.open ?? []).map((poll) => (
          <div key={poll.id} className="flex items-center justify-between gap-2 border border-white/10 p-2 text-xs">
            <span>{poll.title}</span>
            <Button size="sm" variant="outline" onClick={() => close.mutate({ pollId: poll.id })}>Close</Button>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <p className="font-mono text-xs text-zinc-400">Pending proposals</p>
        {(proposals.data ?? []).map((proposal) => (
          <div key={proposal.id} className="border border-white/10 p-2 text-xs">
            <p>{proposal.title}</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => review.mutate({ proposalId: proposal.id, approve: true })}>Approve</Button>
              <Button size="sm" variant="outline" onClick={() => review.mutate({ proposalId: proposal.id, approve: false })}>Reject</Button>
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs">Cap share
          <Input value={capShare} onChange={(event) => setCapShare(event.target.value)} className="mt-1 bg-black/50" />
        </label>
        <label className="text-xs">Proposal reputation
          <Input value={proposalReputation} onChange={(event) => setProposalReputation(event.target.value)} className="mt-1 bg-black/50" />
        </label>
        <label className="text-xs">SKY444T unit weight
          <Input value={weightSky} onChange={(event) => setWeightSky(event.target.value)} className="mt-1 bg-black/50" />
        </label>
        <label className="text-xs">DOGE unit weight
          <Input value={weightDoge} onChange={(event) => setWeightDoge(event.target.value)} className="mt-1 bg-black/50" />
        </label>
        <label className="text-xs">TRUMP unit weight
          <Input value={weightTrump} onChange={(event) => setWeightTrump(event.target.value)} className="mt-1 bg-black/50" />
        </label>
      </div>
      <Button
        size="sm"
        onClick={() => save.mutate({
          capShare: Number(capShare) || settings.data?.capShare || 0.1,
          proposalReputation: Number.parseInt(proposalReputation, 10) || 25,
          table: {
            SKY444T: Number(weightSky) || 1,
            DOGE: Number(weightDoge) || 1,
            TRUMP: Number(weightTrump) || 1,
          },
        })}
      >
        Save weight table and cap
      </Button>
    </section>
  );
}

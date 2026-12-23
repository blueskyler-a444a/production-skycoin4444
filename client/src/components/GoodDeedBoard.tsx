import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getLoginUrl } from "@/const";

export function GoodDeedBoard() {
  const { isAuthenticated } = useAuth();
  const deeds = trpc.charity.goodDeeds.useQuery(undefined, { refetchInterval: 10_000 });
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const post = trpc.charity.postGoodDeed.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Good Deed Bounty posted");
        setTitle("");
        setSummary("");
        deeds.refetch();
      }
    },
  });
  const complete = trpc.charity.completeGoodDeed.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(result.alreadyCompleted ? "Already checked off" : `Checked off · +${result.sky444tAwarded} SKY444T`);
        deeds.refetch();
      }
    },
  });
  const upvote = trpc.charity.upvoteGoodDeed.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Peer upvote saved");
        deeds.refetch();
      }
    },
  });

  return (
    <section className="space-y-4" data-testid="good-deed-board">
      <div>
        <p className="font-mono text-[10px] tracking-[0.22em] text-cyan-300">GOOD DEED BOUNTIES</p>
        <h2 className="mt-1 text-2xl font-black text-white">Tiny challenges. Real follow-through.</h2>
        <p className="mt-2 text-sm text-zinc-400">Check off a deed you actually did. Completions are idempotent, rate-limited, and award sandbox SKY444T plus Good Karma.</p>
      </div>
      {isAuthenticated ? (
        <div className="rounded-2xl border border-white/10 p-4">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Buy a stranger coffee" className="border-white/10 bg-white/5" />
          <Textarea value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="A short, kind challenge others can try." className="mt-2 border-white/10 bg-white/5" />
          <Button className="mt-3" disabled={post.isPending} onClick={() => post.mutate({ title, summary })}>Post bounty</Button>
        </div>
      ) : (
        <a href={getLoginUrl()} className="text-sm text-cyan-300 underline">Sign in to post or check off a deed</a>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {(deeds.data ?? []).map((deed) => (
          <article key={deed.id} className="rounded-2xl border border-white/10 p-4">
            <h3 className="font-semibold text-white">{deed.title}</h3>
            <p className="mt-1 text-sm text-zinc-400">{deed.summary}</p>
            <p className="mt-2 font-mono text-[11px] text-zinc-500">{deed.completionCount} done · {deed.upvoteCount} upvotes</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={!isAuthenticated || complete.isPending} onClick={() => complete.mutate({ bountyId: deed.id })}>I did this</Button>
              <Button size="sm" variant="outline" disabled={!isAuthenticated || upvote.isPending} onClick={() => upvote.mutate({ bountyId: deed.id })}>Upvote</Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

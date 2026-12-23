import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { BOUNTY_CATEGORIES, SPRINT82_DISCLAIMER, type BountyCategoryId } from "@shared/sprint82";

export default function Bounties() {
  const { user } = useAuth();
  const [category, setCategory] = useState<BountyCategoryId | "all">("all");
  const list = trpc.bounties.list.useQuery(category === "all" ? undefined : { category }, { refetchInterval: 8000 });
  const utils = trpc.useUtils();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reward, setReward] = useState(25);
  const [formCategory, setFormCategory] = useState<BountyCategoryId>("code-help");
  const [proofs, setProofs] = useState<Record<number, string>>({});

  const refresh = () => utils.bounties.list.invalidate();
  const create = trpc.bounties.create.useMutation({
    onSuccess: async (result) => {
      if (!result.success) return toast.error(result.message);
      toast.success("Bounty posted. Reward is locked in sandbox escrow.");
      setTitle("");
      setDescription("");
      await refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const claim = trpc.bounties.claim.useMutation({ onSuccess: async (result) => { if (!result.success) return toast.error(result.message); toast.success("Bounty claimed."); await refresh(); }, onError: (error) => toast.error(error.message) });
  const submitProof = trpc.bounties.submitProof.useMutation({ onSuccess: async (result) => { if (!result.success) return toast.error(result.message); toast.success("Proof submitted."); await refresh(); }, onError: (error) => toast.error(error.message) });
  const approve = trpc.bounties.approve.useMutation({ onSuccess: async (result) => { if (!result.success) return toast.error(result.message); toast.success("Escrow released: 85% helper, 10% charity, 5% platform."); await refresh(); }, onError: (error) => toast.error(error.message) });
  const cancel = trpc.bounties.cancel.useMutation({ onSuccess: async (result) => { if (!result.success) return toast.error(result.message); toast.success("Bounty cancelled and escrow refunded."); await refresh(); }, onError: (error) => toast.error(error.message) });

  const requireAuth = () => {
    if (!user) {
      window.location.href = getLoginUrl();
      return false;
    }
    return true;
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-28 text-white">
      <section aria-label="Peer to peer micro bounty and gig board" className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
        <header>
          <p className="font-mono text-xs tracking-[0.25em] text-amber-300">SKY444T ESCROW · 85 / 10 / 5</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Micro-Bounty & Gig Board</h1>
          <p className="mt-2 text-sm text-white/60">Post a gig, lock SKY444T in server-side escrow, and release 85% to the helper, 10% to charity, and 5% platform after you approve the proof. Cancel refunds the poster while work is still open or claimed.</p>
          <p className="mt-2 text-xs text-zinc-500">{SPRINT82_DISCLAIMER}</p>
        </header>

        <form
          className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!requireAuth()) return;
            create.mutate({ title, description, category: formCategory, rewardSky444t: reward });
          }}
        >
          <h2 className="font-bold">Post a micro-bounty</h2>
          <input aria-label="Bounty title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" className="h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-sm" />
          <textarea aria-label="Bounty description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What help do you need?" className="min-h-24 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm" />
          <div className="grid gap-3 sm:grid-cols-2">
            <select aria-label="Bounty category" value={formCategory} onChange={(event) => setFormCategory(event.target.value as BountyCategoryId)} className="h-11 rounded-xl border border-white/10 bg-black/40 px-3 text-sm">
              {BOUNTY_CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <input aria-label="Bounty reward" type="number" min={10} max={5000} value={reward} onChange={(event) => setReward(Number(event.target.value))} className="h-11 rounded-xl border border-white/10 bg-black/40 px-3 text-sm" />
          </div>
          <button type="submit" className="h-11 w-full rounded-xl bg-amber-300 font-semibold text-slate-950">Lock reward and post</button>
        </form>

        <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
          <button type="button" onClick={() => setCategory("all")} className={`h-10 shrink-0 rounded-full px-3 text-xs ${category === "all" ? "bg-white/15" : "border border-white/10"}`}>All</button>
          {BOUNTY_CATEGORIES.map((item) => (
            <button key={item.id} type="button" onClick={() => setCategory(item.id)} className={`h-10 shrink-0 rounded-full px-3 text-xs ${category === item.id ? "bg-amber-300/20 text-amber-100" : "border border-white/10"}`}>{item.label}</button>
          ))}
        </div>

        <div className="space-y-3">
          {(list.data?.bounties ?? []).length === 0 ? <p className="rounded-2xl border border-white/10 p-4 text-sm text-zinc-400">No stored bounties yet.</p> : null}
          {(list.data?.bounties ?? []).map((bounty) => (
            <article key={bounty.id} className="rounded-2xl border border-white/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{bounty.title}</h3>
                <span className="font-mono text-sm text-amber-200">{bounty.rewardSky444t} SKY444T</span>
              </div>
              <p className="mt-1 text-xs uppercase tracking-wider text-cyan-300">{bounty.category} · {bounty.status}</p>
              <p className="mt-2 text-sm text-white/70">{bounty.description}</p>
              {bounty.proofText ? <p className="mt-2 rounded-xl bg-white/5 p-3 text-xs text-zinc-300">Proof: {bounty.proofText}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {bounty.status === "open" && user?.id !== bounty.posterId ? <button type="button" className="h-10 rounded-lg bg-cyan-400 px-3 text-xs font-semibold text-slate-950" onClick={() => { if (!requireAuth()) return; claim.mutate({ bountyId: bounty.id }); }}>Claim</button> : null}
                {bounty.helperId === user?.id && (bounty.status === "claimed" || bounty.status === "submitted") ? (
                  <>
                    <input aria-label={`Proof for bounty ${bounty.id}`} value={proofs[bounty.id] ?? ""} onChange={(event) => setProofs((current) => ({ ...current, [bounty.id]: event.target.value }))} placeholder="Deliverable / proof" className="h-10 min-w-[12rem] flex-1 rounded-lg border border-white/10 bg-black/40 px-3 text-xs" />
                    <button type="button" className="h-10 rounded-lg border border-white/15 px-3 text-xs" onClick={() => submitProof.mutate({ bountyId: bounty.id, proofText: proofs[bounty.id] ?? "" })}>Submit proof</button>
                  </>
                ) : null}
                {bounty.posterId === user?.id && bounty.status === "submitted" ? <button type="button" className="h-10 rounded-lg bg-[#00ff9d] px-3 text-xs font-semibold text-slate-950" onClick={() => approve.mutate({ bountyId: bounty.id })}>Approve & release</button> : null}
                {bounty.posterId === user?.id && (bounty.status === "open" || bounty.status === "claimed") ? <button type="button" className="h-10 rounded-lg border border-white/15 px-3 text-xs" onClick={() => cancel.mutate({ bountyId: bounty.id })}>Cancel & refund</button> : null}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

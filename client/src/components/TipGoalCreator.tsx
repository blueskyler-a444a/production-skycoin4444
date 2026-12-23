import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TipGoalBar } from "@/components/TipGoalBar";

export function TipGoalCreator() {
  const { user, isAuthenticated } = useAuth();
  const create = trpc.tipGoals.create.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Live tip-goal challenge opened");
    },
  });
  const [form, setForm] = useState({ title: "Neon studio upgrade", targetAmount: 100, rewardDescription: "Unlock a thank-you stream shoutout", charityCause: "Charity Impact" });
  if (!isAuthenticated || !user) return null;
  return (
    <section className="rounded-xl border border-white/10 p-4" data-testid="tip-goal-creator">
      <h2 className="font-semibold">Live Tip-Goal Challenge</h2>
      <p className="mt-1 text-xs text-zinc-400">Tips increment the goal atomically. Hitting 100% unlocks the milestone celebration.</p>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="border-white/10 bg-white/5" />
        <Input type="number" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: Number(e.target.value) })} className="border-white/10 bg-white/5" />
        <Input value={form.rewardDescription} onChange={(e) => setForm({ ...form, rewardDescription: e.target.value })} className="border-white/10 bg-white/5" />
        <Input value={form.charityCause} onChange={(e) => setForm({ ...form, charityCause: e.target.value })} className="border-white/10 bg-white/5" />
      </div>
      <Button className="mt-3" size="sm" onClick={() => create.mutate(form)}>Create tip goal</Button>
      <div className="mt-3"><TipGoalBar creatorId={user.id} /></div>
    </section>
  );
}

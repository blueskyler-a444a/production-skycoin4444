import { useEffect, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_EASTER_EGGS, isEasterEggKey, type EasterEggKey } from "@shared/sprint80";

export function AdminWishlistQueue() {
  const queue = trpc.wishlist.adminQueue.useQuery();
  const update = trpc.wishlist.updateFulfillment.useMutation({ onSuccess: () => queue.refetch() });
  return (
    <section className="cyber-card space-y-3 p-5" data-testid="admin-wishlist-queue">
      <h2 className="font-mono text-sm text-[#00ff9d]">Wishlist Spoil-from-Shop fulfillment</h2>
      <p className="text-xs text-zinc-400">Admin sees the recipient shipping snapshot. Buyers never receive this address.</p>
      {(queue.data ?? []).length === 0 && <p className="text-sm text-zinc-400">No wishlist gifts yet.</p>}
      {(queue.data ?? []).map((order) => (
        <div key={order.id} className="rounded-xl border border-white/10 p-3 text-sm">
          <p>#{order.id} · buyer {order.buyerId} → recipient {order.recipientId} · {order.title} · {order.paymentStatus}</p>
          <p className="mt-1 text-xs text-zinc-400">{order.shipping.name}, {order.shipping.line1}, {order.shipping.city}</p>
          <p className="font-mono text-xs">charity {order.charityAmount} · platform {order.platformAmount} · {order.fulfillmentStatus}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["pending", "ordered_from_supplier", "shipped", "delivered"] as const).map((status) => (
              <Button key={status} size="sm" variant="outline" onClick={() => update.mutate({ orderId: order.id, status })}>{status}</Button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

type EggDraft = {
  title: string;
  dedication: string;
  kidsNames: string;
  customNotes: string;
  enabled: boolean;
  colorPrimary: string;
  colorSecondary: string;
  colorAccent: string;
};

export function AdminEasterEggs() {
  const eggs = trpc.easterEggs.adminList.useQuery();
  const update = trpc.easterEggs.adminUpdate.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Easter egg saved");
        eggs.refetch();
      }
    },
  });
  const [drafts, setDrafts] = useState<Record<string, EggDraft>>({});

  useEffect(() => {
    if (!eggs.data) return;
    const next: typeof drafts = {};
    for (const egg of eggs.data) {
      const defaults = isEasterEggKey(egg.eggKey) ? DEFAULT_EASTER_EGGS[egg.eggKey] : DEFAULT_EASTER_EGGS.kids;
      next[egg.eggKey] = {
        title: egg.title,
        dedication: egg.dedication,
        kidsNames: egg.kidsNames ?? "",
        customNotes: egg.customNotes ?? "",
        enabled: egg.enabled,
        colorPrimary: egg.colorPrimary ?? defaults.colorPrimary,
        colorSecondary: egg.colorSecondary ?? defaults.colorSecondary,
        colorAccent: egg.colorAccent ?? defaults.colorAccent,
      };
    }
    setDrafts(next);
  }, [eggs.data]);

  return (
    <section className="cyber-card space-y-4 p-5" data-testid="admin-easter-eggs">
      <h2 className="font-mono text-sm text-[#00ff9d]">Easter Eggs customizer</h2>
      <p className="text-xs text-zinc-400">Edit each display name, Dad’s message, colors, and on/off. Contact details, surnames, ages, schools, locations, and photos are rejected.</p>
      {(eggs.data ?? []).map((egg) => {
        const draft = drafts[egg.eggKey];
        if (!draft) return null;
        return (
          <div key={egg.eggKey} className="space-y-2 rounded-xl border border-white/10 p-3" data-testid={`admin-egg-${egg.eggKey}`}>
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs uppercase text-[#f59e0b]">{egg.eggKey}</p>
              <Switch checked={draft.enabled} onCheckedChange={(enabled) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, enabled } })} />
            </div>
            <Input value={draft.title} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, title: e.target.value } })} className="border-white/10 bg-white/5" />
            <Input value={draft.kidsNames} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, kidsNames: e.target.value } })} placeholder="Display name" className="border-white/10 bg-white/5" />
            <Textarea value={draft.dedication} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, dedication: e.target.value } })} className="border-white/10 bg-white/5" />
            <Textarea value={draft.customNotes} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, customNotes: e.target.value } })} placeholder="Inside jokes or notes" className="border-white/10 bg-white/5" />
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[10px] text-zinc-400">Primary
                <Input type="color" value={draft.colorPrimary} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, colorPrimary: e.target.value } })} className="mt-1 h-9 border-white/10 bg-white/5 p-1" />
              </label>
              <label className="text-[10px] text-zinc-400">Secondary
                <Input type="color" value={draft.colorSecondary} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, colorSecondary: e.target.value } })} className="mt-1 h-9 border-white/10 bg-white/5 p-1" />
              </label>
              <label className="text-[10px] text-zinc-400">Accent
                <Input type="color" value={draft.colorAccent} onChange={(e) => setDrafts({ ...drafts, [egg.eggKey]: { ...draft, colorAccent: e.target.value } })} className="mt-1 h-9 border-white/10 bg-white/5 p-1" />
              </label>
            </div>
            <Button size="sm" onClick={() => update.mutate({ eggKey: egg.eggKey as EasterEggKey, ...draft })}>Save {egg.eggKey}</Button>
          </div>
        );
      })}
    </section>
  );
}

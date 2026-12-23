import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function VipClubConfigurator() {
  const utils = trpc.useUtils();
  const [name, setName] = useState("Sky444 VIP Lounge");
  const [perks, setPerks] = useState("VIP Supporter Badge, VIP lounge feed, Top supporter leaderboard");
  const [pass, setPass] = useState("50");
  const [update, setUpdate] = useState("");
  const configure = trpc.creators.configureVipClub.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("VIP Club saved. 10% of every pass routes to charity.");
      void utils.creators.list.invalidate();
    },
  });
  const post = trpc.creators.postVipUpdate.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("VIP lounge update posted.");
        setUpdate("");
      }
    },
  });

  return (
    <section className="cyber-card space-y-3 p-4" data-testid="vip-club-config" aria-labelledby="vip-config-heading">
      <h2 id="vip-config-heading" className="font-mono text-sm tracking-[0.18em] text-amber-300">CREATOR VIP CLUB</h2>
      <Input aria-label="VIP Club name" value={name} onChange={(event) => setName(event.target.value)} />
      <Input aria-label="VIP perks" value={perks} onChange={(event) => setPerks(event.target.value)} />
      <Input aria-label="Monthly pass SKY444T" value={pass} onChange={(event) => setPass(event.target.value)} />
      <Button
        onClick={() => configure.mutate({
          name,
          perks: perks.split(",").map((perk) => perk.trim()).filter(Boolean),
          monthlyPassSky444t: Number(pass),
        })}
      >
        Save VIP Club
      </Button>
      <div className="flex gap-2">
        <Input aria-label="VIP lounge update" value={update} onChange={(event) => setUpdate(event.target.value)} placeholder="VIP-only lounge note" />
        <Button variant="outline" onClick={() => post.mutate({ body: update })}>Post update</Button>
      </div>
      <p className="text-[11px] text-zinc-500">SKY444T remains a $0 Sepolia testnet utility credit modeled at $0.44. Passes are sandbox-only.</p>
    </section>
  );
}

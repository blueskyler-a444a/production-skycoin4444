import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CREATOR_STUDIO_DISCLAIMER } from "@shared/creator-studio";
import { getLoginUrl } from "@/const";

const SOURCE_LABELS: Record<string, string> = {
  "universal-tips": "Universal Tips",
  "vip-clubs": "VIP Clubs",
  "wishlist-gifts": "Wishlist Gifts",
  "date-raffles": "Date Raffles",
  bounties: "Bounties",
};

export default function StudioHub() {
  const { isAuthenticated } = useAuth();
  const preview = trpc.sprint83.studioPublicPreview.useQuery();
  const studio = trpc.sprint83.studio.useQuery(undefined, { enabled: isAuthenticated });
  const save = trpc.sprint83.saveStudioSettings.useMutation({
    onSuccess: () => {
      toast.success("Studio settings saved");
      studio.refetch();
    },
  });
  const csv = trpc.sprint83.exportStudioCsv.useQuery(undefined, { enabled: false });
  const [tipGoal, setTipGoal] = useState("100");
  const [vipPrice, setVipPrice] = useState("50");
  const [note, setNote] = useState("");

  const totals = studio.data?.totals;
  const cards = useMemo(() => ([
    ["universal-tips", totals?.["universal-tips"] ?? 0],
    ["vip-clubs", totals?.["vip-clubs"] ?? 0],
    ["wishlist-gifts", totals?.["wishlist-gifts"] ?? 0],
    ["date-raffles", totals?.["date-raffles"] ?? 0],
    ["bounties", totals?.bounties ?? 0],
  ] as const), [totals]);

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-4 py-8 text-zinc-100" data-testid="creator-studio">
      <div className="mx-auto max-w-5xl space-y-6">
        <p className="font-mono text-[11px] tracking-[0.3em] text-cyan-400">SHOP & ECONOMY</p>
        <h1 className="break-words text-3xl font-black sm:text-4xl">Creator Earnings & Charity Impact Studio</h1>
        <p className="max-w-3xl text-sm leading-6 text-zinc-400">{preview.data?.disclaimer ?? CREATOR_STUDIO_DISCLAIMER}</p>

        {!isAuthenticated ? (
          <div className="rounded-2xl border border-white/10 p-6">
            <p className="text-sm text-zinc-300">Sign in with PGP to open your earnings ledger, tip goal, and CSV export.</p>
            <a href={getLoginUrl()} className="mt-3 inline-block text-cyan-300 underline">Open login</a>
          </div>
        ) : studio.isLoading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white/5" />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4">
                <p className="font-mono text-[10px] text-cyan-300">TOTAL EARNED</p>
                <p className="mt-1 text-3xl font-black">{totals?.totalEarned ?? 0} SKY444T</p>
              </div>
              <div className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
                <p className="font-mono text-[10px] text-amber-200">CHARITY RAISED BY YOUR AUDIENCE</p>
                <p className="mt-1 text-3xl font-black">{totals?.charityRaised ?? 0} SKY444T</p>
              </div>
              <div className="rounded-2xl border border-white/10 p-4">
                <p className="font-mono text-[10px] text-zinc-400">TIP GOAL</p>
                <p className="mt-1 text-3xl font-black">{studio.data?.tipGoal.pct ?? 0}%</p>
                <p className="text-xs text-zinc-500">{studio.data?.tipGoal.earned ?? 0} / {studio.data?.tipGoal.goal ?? 100}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {cards.map(([source, amount]) => (
                <div key={source} className="rounded-xl border border-white/10 p-3">
                  <p className="text-xs text-zinc-400">{SOURCE_LABELS[source]}</p>
                  <p className="font-mono text-lg text-cyan-200">{amount}</p>
                </div>
              ))}
            </div>

            <section className="rounded-2xl border border-white/10 p-5" data-testid="studio-supporters">
              <h2 className="font-semibold">Top supporters</h2>
              {(studio.data?.topSupporters ?? []).length === 0 ? (
                <p className="mt-2 text-sm text-zinc-500">No supporters yet. Share your impact card after the first tip.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {studio.data?.topSupporters.map((row) => (
                    <li key={row.userId} className="flex justify-between text-sm">
                      <span>{row.name}</span>
                      <span className="font-mono text-cyan-200">{row.amount} SKY444T · {row.gifts} gifts</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 p-5" data-testid="studio-ledger">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Recent earnings ledger</h2>
                <Button
                  size="sm"
                  variant="outline"
                  data-hawking-target="studio-csv"
                  onClick={async () => {
                    const result = await csv.refetch();
                    const blob = new Blob([result.data?.csv ?? studio.data?.csv ?? ""], { type: "text/csv" });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = result.data?.filename ?? "creator-studio.csv";
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Export CSV
                </Button>
              </div>
              <div className="mt-3 space-y-2">
                {(studio.data?.ledger ?? []).length === 0 && <p className="text-sm text-zinc-500">Ledger is empty until tips, gifts, raffles, VIP, or bounties land.</p>}
                {(studio.data?.ledger ?? []).map((row) => (
                  <div key={row.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/5 p-3 text-sm">
                    <span>{SOURCE_LABELS[row.source]} · {row.counterpartyName}</span>
                    <span className="font-mono text-cyan-200">{row.amount} · charity {row.charityAmount}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 p-5" data-testid="studio-actions">
              <h2 className="font-semibold">Quick actions</h2>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <label className="space-y-1 text-xs">
                  Tip goal (SKY444T)
                  <Input value={tipGoal} onChange={(e) => setTipGoal(e.target.value)} className="border-white/10 bg-black/40" />
                </label>
                <label className="space-y-1 text-xs">
                  VIP club price
                  <Input value={vipPrice} onChange={(e) => setVipPrice(e.target.value)} className="border-white/10 bg-black/40" />
                </label>
                <label className="space-y-1 text-xs md:col-span-3">
                  Impact card note
                  <Textarea value={note} onChange={(e) => setNote(e.target.value)} className="border-white/10 bg-black/40" />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button data-hawking-target="studio-tip-goal" onClick={() => save.mutate({ tipGoalSky444t: Number(tipGoal) || 100 })}>Configure Tip Goal</Button>
                <Button variant="outline" data-hawking-target="studio-vip" onClick={() => save.mutate({ vipClubEnabled: true, vipClubPriceSky444t: Number(vipPrice) || 50 })}>Configure VIP Club</Button>
                <Button
                  variant="outline"
                  data-hawking-target="studio-share"
                  onClick={async () => {
                    const card = `${note || studio.data?.settings.impactCardNote} · ${totals?.charityRaised ?? 0} SKY444T charity modeled · ${window.location.origin}/studio`;
                    try {
                      await navigator.clipboard.writeText(card);
                      toast.success("Impact card copied");
                    } catch {
                      toast.message(card);
                    }
                  }}
                >
                  Share Impact Card
                </Button>
              </div>
              {studio.data?.settings.vipClubEnabled && <Badge className="mt-3 border-emerald-400/30 text-emerald-200">VIP club on · {studio.data.settings.vipClubPriceSky444t} SKY444T</Badge>}
            </section>
          </>
        )}

        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/creator-studio" className="text-cyan-300 underline">Studio status</Link>
          <Link href="/creator" className="text-cyan-300 underline">Creator dashboard / VIP club</Link>
          <Link href="/social" className="text-cyan-300 underline">Social feed</Link>
          <Link href="/reels" className="text-cyan-300 underline">SkyReels</Link>
        </div>
      </div>
    </div>
  );
}

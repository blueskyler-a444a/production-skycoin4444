import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, TrendingUp, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

export default function Discover() {
  const [searchQuery, setSearchQuery] = useState("");
  const { data: creatorsRaw, isLoading: loadingCreators } = trpc.explore.discoverUsers.useQuery();
  const { data: trendingRaw, isLoading: loadingTrends } = trpc.explore.getTrending.useQuery();

  const creators = useMemo(() => {
    const list = Array.isArray(creatorsRaw) ? creatorsRaw : [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((creator: any) =>
      `${creator.name ?? ""} ${creator.username ?? ""}`.toLowerCase().includes(q),
    );
  }, [creatorsRaw, searchQuery]);

  const trends = Array.isArray(trendingRaw) ? trendingRaw : [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <SimulatedPreviewBanner feature="Discover" />
        <h1 className="text-2xl font-semibold tracking-tight">Discover</h1>
        <p className="mt-2 text-sm text-slate-400">
          Creators and hashtags come from stored platform data. Empty lists mean nothing is published yet.
        </p>

        <div className="relative mt-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Filter published creators"
            aria-label="Filter published creators"
            className="border-white/10 bg-white/5 pl-9 text-white"
          />
        </div>

        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <Users className="h-4 w-4 text-cyan-400" /> Creators
          </h2>
          {loadingCreators ? (
            <p className="text-sm text-slate-400">Loading creators…</p>
          ) : creators.length === 0 ? (
            <Card className="border-white/10 bg-[#111827] p-6 text-sm text-slate-400">
              No creators are published yet. Open Explore or Social to browse current posts.
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {creators.map((creator: any) => (
                <Link key={creator.id} href={`/profile/${creator.username ?? creator.id}`}>
                  <Card className="border-white/10 bg-[#111827] p-4 hover:border-cyan-500/40">
                    <div className="font-medium">{creator.name ?? creator.username ?? "Member"}</div>
                    <div className="text-xs text-slate-400">@{creator.username ?? creator.id}</div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <TrendingUp className="h-4 w-4 text-orange-400" /> Hashtags
          </h2>
          {loadingTrends ? (
            <p className="text-sm text-slate-400">Loading hashtags…</p>
          ) : trends.length === 0 ? (
            <Card className="border-white/10 bg-[#111827] p-6 text-sm text-slate-400">
              No trending hashtags are published yet.
            </Card>
          ) : (
            <div className="flex flex-wrap gap-2">
              {trends.slice(0, 12).map((trend: any) => (
                <Link key={trend.hashtag ?? trend.tag} href="/hashtags">
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm">
                    #{String(trend.hashtag ?? trend.tag ?? "tag").replace(/^#/, "")}
                    {trend.count != null ? ` · ${trend.count}` : ""}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/community">
            <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">Browse communities</Button>
          </Link>
          <Link href="/explore">
            <Button variant="outline" className="border-white/15 text-white hover:bg-white/5">Open Explore</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

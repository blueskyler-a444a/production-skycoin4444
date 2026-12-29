import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PageHeader } from "@/components/PageHeader";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Input } from "@/components/ui/input";
import {
  Compass, TrendingUp, Users, Video, Gamepad2, Coins, Heart,
  Code2, Globe, Zap, Star, Radio, Search, Hash, Flame, Sparkles
} from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { unpublishedConcretePaths, unpublishedRouteLabel } from "@shared/unpublished-routes";

const CATEGORIES = [
  { icon: TrendingUp, label: "Trending",    desc: "Stored trending posts",           href: "/social",      color: "text-primary",    bg: "bg-primary/10" },
  { icon: Radio,      label: "Live",        desc: "Stored stream records only",      href: "/streaming",   color: "text-red-400",    bg: "bg-red-500/10" },
  { icon: Video,      label: "Reels",       desc: "Short-form video",                href: "/reels",       color: "text-pink-400",   bg: "bg-pink-500/10" },
  { icon: Gamepad2,   label: "Gaming",      desc: "Tournaments and arcade games",    href: "/arcade",      color: "text-purple-400", bg: "bg-purple-500/10" },
  { icon: Coins,      label: "DeFi",        desc: "Financial features are disabled", href: "/staking",     color: "text-amber-400",  bg: "bg-amber-500/10" },
  { icon: Heart,      label: "Charity",     desc: "Donations are disabled",          href: "/charity",     color: "text-rose-400",   bg: "bg-rose-500/10" },
  { icon: Code2,      label: "Dev Tools",   desc: "AI coding and developer assets",  href: "/ai-engineer", color: "text-cyan-400",   bg: "bg-cyan-500/10" },
  { icon: Users,      label: "Communities", desc: "Groups and forums",               href: "/community",   color: "text-violet-400", bg: "bg-violet-500/10" },
  { icon: Globe,      label: "Governance",  desc: "Stored proposals; token voting stays disabled",      href: "/governance",  color: "text-blue-400",   bg: "bg-blue-500/10" },
  { icon: Star,       label: "Marketplace", desc: "Checkout is disabled",            href: "/marketplace", color: "text-orange-400", bg: "bg-orange-500/10" },
  { icon: Zap,        label: "Asset preview", desc: "No token sale is open",         href: "/ico",         color: "text-yellow-400", bg: "bg-yellow-500/10" },
  { icon: Hash,       label: "Channels",    desc: "Creator channels & subscriptions",href: "/channels",    color: "text-green-400",  bg: "bg-green-500/10" },
];

export default function Explore() {
  const [search, setSearch] = useState("");
  const { user } = useAuth();
  const { data: trending, isLoading: trendingLoading, isError: trendingError, refetch: refetchTrending } = trpc.feed.trending.useQuery();
  const { data: liveStreams, isLoading: streamsLoading, isError: streamsError, refetch: refetchStreams } = trpc.stream.live.useQuery();
  const { data: suggestions } = trpc.user.suggestedFollows.useQuery(undefined, { enabled: !!user, retry: false });

  const filteredCategories = CATEGORIES.filter(c =>
    !search || c.label.toLowerCase().includes(search.toLowerCase()) || c.desc.toLowerCase().includes(search.toLowerCase())
  );
  const betaRoutes = unpublishedConcretePaths().filter((path) => {
    if (!search) return true;
    const needle = search.toLowerCase();
    return path.includes(needle) || unpublishedRouteLabel(path).toLowerCase().includes(needle);
  });

  return (
    <div className="container overflow-x-hidden py-8 max-w-6xl animate-page-in space-y-8">
      <PageHeader backHref="/social" icon={Compass} title="Explore" subtitle="Discover everything the SKYCOIN4444 ecosystem has to offer" />

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          aria-label="Search categories, creators, and topics"
          placeholder="Search categories, creators, topics..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Category Grid */}
      <section>
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Compass className="w-5 h-5 text-primary" /> Browse Categories
        </h2>
        {filteredCategories.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching categories"
            description="Try a broader search, or browse the social feed and live pages."
            actionLabel="Open Social"
            actionHref="/social"
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filteredCategories.map(c => (
              <Link key={c.label} href={c.href}>
                <div className="surface-card p-4 text-center cursor-pointer group">
                  <div className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform`}>
                    <c.icon className={`w-5 h-5 ${c.color}`} />
                  </div>
                  <div className="font-semibold text-xs mb-1">{c.label}</div>
                  <div className="text-xs text-muted-foreground leading-tight">{c.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" /> Beta &amp; Coming Soon
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">These areas are reachable previews. They stay out of the top navigation while they are unfinished.</p>
        {betaRoutes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No beta areas match that search.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {betaRoutes.map((path) => (
              <Link key={path} href={path}>
                <div className="surface-card flex items-center justify-between gap-3 p-3 cursor-pointer">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{unpublishedRouteLabel(path)}</div>
                    <div className="truncate text-xs text-muted-foreground">{path}</div>
                  </div>
                  <Badge variant="outline" className="shrink-0 border-amber-400/40 text-amber-200">Coming soon</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {streamsError && (
        <EmptyState
          icon={Radio}
          title="Live streams could not load"
          description="Streaming is temporarily unavailable. You can retry or open the rest of Explore."
          actionLabel="Retry"
          onAction={() => { void refetchStreams(); }}
        />
      )}

      {streamsLoading && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="surface-card overflow-hidden">
              <div className="skeleton aspect-video rounded-none" />
              <div className="space-y-2 p-3">
                <div className="skeleton h-3 w-2/3" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Live Streams */}
      {liveStreams && (liveStreams as any[]).length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Radio className="w-5 h-5 text-red-400" />
              <span>Stored stream records</span>
              <Badge className="bg-slate-600 text-white text-xs">No live ingest</Badge>
            </h2>
            <Link href="/streaming">
              <Button variant="ghost" size="sm">See all →</Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {(liveStreams as any[]).slice(0, 3).map((s: any) => (
              <Link key={s.id} href="/streaming">
                <div className="surface-card overflow-hidden hover:border-red-500/40 transition-all cursor-pointer group">
                  <div className="aspect-video bg-gradient-to-br from-zinc-800 to-zinc-900 relative flex items-center justify-center">
                    <Radio className="w-8 h-8 text-red-400 opacity-60" />
                    <Badge className="absolute top-2 left-2 bg-slate-700 text-white text-xs" aria-label="Stored stream record, not a verified live broadcast">Stored</Badge>
                  </div>
                  <div className="p-3">
                    <div className="font-semibold text-sm truncate">{s.title}</div>
                    <div className="text-xs text-muted-foreground mt-1">{s.category || "Stored stream"}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {trendingLoading && (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="surface-card space-y-2 p-4">
              <div className="skeleton h-3 w-1/3" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </section>
      )}

      {trendingError && (
        <EmptyState
          icon={Flame}
          title="Trending hashtags could not load"
          description="Hashtag data is temporarily unavailable. You can retry or open Social."
          actionLabel="Retry"
          onAction={() => { void refetchTrending(); }}
        />
      )}

      {!trendingLoading && !trendingError && trending && (trending as any[]).length === 0 && (
        <EmptyState
          icon={Flame}
          title="No trending hashtags yet"
          description="When people start posting, the most used hashtags will appear here."
          actionLabel="Open Social"
          actionHref="/social"
        />
      )}

      {/* Trending hashtags from the database. These are not fabricated posts. */}
      {trending && (trending as any[]).length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-400" /> Trending hashtags
            </h2>
            <Link href="/social">
              <Button variant="ghost" size="sm">See all →</Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(trending as any[]).slice(0, 4).map((tag: any) => (
              <div key={tag.id || tag.tag || tag.hashtag} className="surface-card p-4 hover:border-primary/30 transition-all">
                <div className="font-semibold text-sm">#{tag.tag || tag.hashtag}</div>
                <p className="text-sm text-muted-foreground mt-1">{tag.postCount ?? tag.count ?? 0} posts</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Suggested Creators */}
      {suggestions && (suggestions as any[]).length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-400" /> Creators to Follow
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {(suggestions as any[]).slice(0, 5).map((u: any) => (
              <Link key={u.id} href={`/creator/${u.handle || u.id}`}>
                <div className="surface-card p-4 text-center hover:border-primary/40 transition-all cursor-pointer group">
                  <Avatar className="w-12 h-12 mx-auto mb-2">
                    <AvatarFallback className="text-sm">{(u.name || u.username || "U")[0]}</AvatarFallback>
                  </Avatar>
                  <div className="font-semibold text-sm truncate">{u.name || u.username}</div>
                  {u.bio && <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{u.bio}</div>}
                  <Badge variant="outline" className="mt-2 text-xs">Follow</Badge>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

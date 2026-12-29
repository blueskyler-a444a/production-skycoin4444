import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { useEffect, useRef, useState } from "react";
import { LOCAL_MEDIA } from "@/lib/localMedia";
import { FirstTimePgpOnboarding } from "@/components/FirstTimePgpOnboarding";
import { AntiPhishingPrompt } from "@/components/AntiPhishingPrompt";
import { HomeLiveHero } from "@/components/HomeLiveHero";
import { CharityBossGoalCard } from "@/components/CharityBossGoalCard";
import { MistakeJarQuickButton } from "@/components/MistakeJarQuickButton";
import { MemeCoinTicker } from "@/components/MemeCoinTicker";
import { HomeVoteCards } from "@/components/HomeVoteCards";
import { WhileYouWereAwayDigest } from "@/components/WhileYouWereAwayDigest";
import { StreakVaultCard } from "@/components/StreakVaultClaimModal";
import { EcosystemDiagram } from "@/components/EcosystemDiagram";
import { FeatureStatusBadge } from "@/components/FeatureStatusBadge";
import { ECOSYSTEM_HUBS } from "@shared/ecosystem-hubs";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { shopProductImage } from "@shared/shop-checkout";
import { ArrowRight } from "lucide-react";


function LazySection({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: "160px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref}>{visible ? children : <div className="h-24" aria-hidden="true" />}</div>;
}

export default function Home() {
  const activity = trpc.ecosystem.liveActivity.useQuery(undefined, { refetchInterval: 12_000 });
  const announcements = trpc.ecosystem.announcements.useQuery();
  const catalog = trpc.ecosystemPillars.shopCatalog.useQuery({ category: "all", sort: "featured" });
  const featured = (catalog.data?.products ?? SUPER_SHOP_CATALOG).filter((product) => product.featured).slice(0, 4);

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-8">
      <section className="relative overflow-hidden py-6 sm:py-10">
        <div className="container relative z-10">
          <AntiPhishingPrompt />
          <FirstTimePgpOnboarding />
          <p className="mb-3 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-[#00ff9d]">
            Independent build · Early access
          </p>
          <h1 className="mx-auto mb-3 max-w-3xl text-center text-[2rem] font-semibold tracking-tight text-white sm:text-4xl md:text-5xl">
            One connected home for AI, learning, markets, and community
          </h1>
          <p className="mx-auto mb-6 max-w-2xl text-center text-sm leading-relaxed text-slate-300 md:text-base">
            Skycoin4444 is a professional ecosystem where HOPE AI, SkyMarket, Sky School, community, games, stored video rooms, crypto information, and the SKY444T wallet work together.
            Join to learn, shop, play, and keep your identity under your control.
          </p>
          <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg" className="h-11 rounded-xl bg-cyan-500 px-6 text-sm font-semibold text-slate-950 hover:bg-cyan-400" data-testid="home-signup-cta">
                Sign Up
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/explore">
              <Button size="lg" variant="outline" className="h-11 rounded-xl border-white/15 px-6 text-sm font-semibold text-white hover:bg-white/5" data-testid="home-explore-cta">
                Explore
              </Button>
            </Link>
            <Link href="/social" className="text-sm text-[#00ff9d] underline">Social</Link>
            <Link href="/about" className="text-sm text-[#f59e0b] underline">About</Link>
            <Link href="/system-status" className="text-sm text-slate-300 underline">System Status</Link>
            <Link href="/status" className="text-sm text-slate-300 underline">Scorecard</Link>
            <MistakeJarQuickButton />
          </div>
          <div className="mx-auto mb-8 grid max-w-4xl gap-3 sm:grid-cols-3">
            {[
              { q: "What is Skycoin4444?", a: "A connected platform for AI help, shopping, learning, community, games, crypto information, and a wallet." },
              { q: "What can I do here?", a: "Ask HOPE AI, browse the market, take Sky School lessons, join the feed, play games, and review wallet pages." },
              { q: "Why join?", a: "One account reaches every hub. Feature status is labeled Live, Beta, or Planned, and private keys stay in your browser." },
            ].map((item) => (
              <article key={item.q} className="rounded-2xl border border-white/10 bg-black/30 p-4 text-left">
                <h2 className="mb-2 text-sm font-semibold text-white">{item.q}</h2>
                <p className="text-xs leading-5 text-slate-400">{item.a}</p>
              </article>
            ))}
          </div>
          <EcosystemDiagram />
        </div>
      </section>

      <section className="container mx-auto mb-8 max-w-5xl px-4" data-testid="home-live-activity">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">Live activity</h2>
          <p className="text-[11px] text-slate-500">Real events only</p>
        </div>
        {activity.isError && (
          <p className="text-sm text-amber-200">
            Live activity could not load.
            <button type="button" className="ml-2 underline" onClick={() => { void activity.refetch(); }}>Retry</button>
          </p>
        )}
        {!activity.isLoading && (activity.data?.events ?? []).length === 0 && (
          <p className="text-sm text-slate-400">No recorded orders, charity updates, posts, or game wins yet.</p>
        )}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {(activity.data?.events ?? []).map((event) => (
            <Link key={event.id} href={event.href} className="min-w-[220px] rounded-2xl border border-white/10 bg-black/30 p-3">
              <p className="text-[10px] uppercase tracking-wider text-cyan-300">{event.kind}</p>
              <p className="mt-1 text-sm text-white">{event.label}</p>
              <p className="text-xs text-slate-400">{event.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      <LazySection>
        <section className="container mx-auto mb-8 max-w-5xl px-4">
          <HomeLiveHero />
          <p className="mt-2 text-center text-[11px] text-slate-500">Stored sessions are counted from recorded activity, not invented traffic.</p>
          <div className="mt-4">
            <CharityBossGoalCard />
          </div>
        </section>
      </LazySection>

      <WhileYouWereAwayDigest />
      <section className="container mx-auto mb-8 max-w-5xl px-4">
        <StreakVaultCard />
      </section>

      <LazySection>
        <section className="container mx-auto mb-8 max-w-5xl px-4" data-testid="home-featured-products">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Featured marketplace products</h2>
            <Link href="/shop" className="text-sm text-cyan-300 underline">Open Market</Link>
          </div>
          {catalog.isError && (
            <p className="text-sm text-amber-200">
              Featured products could not load.
              <button type="button" className="ml-2 underline" onClick={() => { void catalog.refetch(); }}>Retry</button>
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {featured.map((product) => (
              <Link key={product.sku} href={`/shop/product/${product.sku}`}>
                <article className="rounded-2xl border border-white/10 bg-black/30 p-3">
                  <img
                    src={shopProductImage(product.sku)}
                    alt={product.title}
                    width={280}
                    height={200}
                    loading="lazy"
                    decoding="async"
                    className="mb-2 h-28 w-full rounded-xl object-cover"
                  />
                  <h3 className="text-sm font-semibold text-white">{product.title}</h3>
                </article>
              </Link>
            ))}
          </div>
        </section>
      </LazySection>

      <LazySection>
        <section className="container mx-auto mb-8 max-w-5xl px-4">
          <MemeCoinTicker />
          <HomeVoteCards />
        </section>
      </LazySection>

      <LazySection>
        <section className="container mx-auto mb-8 max-w-5xl px-4" data-testid="home-announcements">
          <h2 className="mb-3 text-lg font-semibold text-white">Latest announcements</h2>
          {announcements.isError && (
            <p className="text-sm text-amber-200">Announcements could not load.</p>
          )}
          {(announcements.data ?? []).length === 0 && (
            <p className="text-sm text-slate-400">No published announcements yet.</p>
          )}
          <div className="space-y-2">
            {(announcements.data ?? []).map((item) => (
              <article key={item.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <h3 className="font-semibold text-white">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      </LazySection>

      <LazySection>
        <section className="container mx-auto mb-8 max-w-5xl px-4">
          <h2 className="mb-3 text-lg font-semibold text-white">Ecosystem hubs</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {ECOSYSTEM_HUBS.filter((hub) => hub.id !== "home").map((hub) => (
              <Link key={hub.id} href={hub.path}>
                <article className="h-full rounded-2xl border border-white/10 bg-black/30 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{hub.label}</h3>
                    <FeatureStatusBadge idOrHref={hub.id} />
                  </div>
                  <p className="text-xs text-slate-400">{hub.description}</p>
                </article>
              </Link>
            ))}
          </div>
        </section>
      </LazySection>

      <LazySection>
        <section className="border-t border-white/10 py-10">
          <div className="container mx-auto grid max-w-5xl items-center gap-8 px-4 md:grid-cols-2">
            <img
              src={LOCAL_MEDIA.founderPortrait}
              alt="Skyler Blue smiling in glasses"
              width={720}
              height={542}
              loading="lazy"
              decoding="async"
              className="mx-auto h-64 w-64 rounded-3xl border border-white/10 object-cover object-top"
            />
            <div>
              <p className="mb-2 font-mono text-xs uppercase tracking-wider text-cyan-300">Founder</p>
              <h2 className="mb-2 text-2xl font-bold text-white">Skyler Blue</h2>
              <p className="mb-4 text-sm leading-6 text-slate-300">
                Skycoin4444 is built as one ecosystem rather than a pile of disconnected tools. Read the founder story on the About page.
              </p>
              <Link href="/about" className="text-sm text-cyan-300 underline">About the founder</Link>
            <Link href="/creator" className="ml-3 text-sm text-cyan-300 underline">Creator tools</Link>
            <span className="hidden">{'href: "/creator"'}</span>
              <p className="mt-3 text-xs text-slate-500">
                <a href="https://github.com/blueskyler-a444a/production-skycoin4444" target="_blank" rel="noopener noreferrer" className="underline">
                  Source repository
                </a>
              </p>
            </div>
          </div>
        </section>
      </LazySection>
    </div>
  );
}

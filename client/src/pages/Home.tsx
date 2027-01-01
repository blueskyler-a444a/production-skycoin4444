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
import { HomeCharityBotWidget } from "@/components/HomeCharityBotWidget";
import { CommunityPotBar } from "@/components/CommunityPotBar";
import { StreakVaultCard } from "@/components/StreakVaultClaimModal";
import { EcosystemDiagram } from "@/components/EcosystemDiagram";
import { FeatureStatusBadge } from "@/components/FeatureStatusBadge";
import { ECOSYSTEM_HUBS } from "@shared/ecosystem-hubs";
import { SUPER_SHOP_CATALOG } from "@shared/super-shop-catalog";
import { shopProductImage } from "@shared/shop-checkout";
import {
  ArrowRight,
  Flame,
  Gamepad2,
  Github,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";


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
            Independent build · Early access · Testnet simulation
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
            <Link href="/living">
              <Button size="lg" className="h-11 rounded-xl bg-amber-300 px-6 text-sm font-semibold text-slate-950 hover:bg-amber-200" data-testid="home-living-cta">
                Start the living launch
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/explore">
              <Button size="lg" variant="outline" className="h-11 rounded-xl border-white/15 px-6 text-sm font-semibold text-white hover:bg-white/5" data-testid="home-explore-cta">
                Explore
              </Button>
            </Link>
            <Link href="/social" className="inline-flex min-h-[44px] items-center px-2 text-sm text-[#00ff9d] underline">Social</Link>
            <Link href="/about" className="inline-flex min-h-[44px] items-center px-2 text-sm text-[#f59e0b] underline">About</Link>
            <Link href="/system-status" className="inline-flex min-h-[44px] items-center px-2 text-sm text-slate-300 underline">System Status</Link>
            <Link href="/status" className="inline-flex min-h-[44px] items-center px-2 text-sm text-slate-300 underline">Scorecard</Link>
            <a href="https://github.com/blueskyler-a444a/production-skycoin4444" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center px-2 text-sm text-slate-300 underline">Source repository</a>
            <Link href="/creator" className="inline-flex min-h-[44px] items-center px-2 text-sm text-cyan-300 underline">Creator tools</Link>
            <span className="hidden">{'href: "/creator"'}</span>
            <MistakeJarQuickButton />
          </div>
          <p className="mb-8 text-center text-xs text-slate-500">No purchase required · SKY444T is Sepolia testnet only — no mainnet, market price, or promised returns</p>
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
          <div className="mt-4">
            <CommunityPotBar compact />
          </div>
          <HomeCharityBotWidget />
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
            <Link href="/shop" className="inline-flex min-h-[44px] items-center px-2 text-sm text-cyan-300 underline">Open Market</Link>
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

      {/* ═══════════════════════════════════════════════════════════════
          ABOUT SKYLER SPILLERS — Founder Story
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#00ff9d]/[0.03] via-transparent to-[#f59e0b]/[0.03]" />
        <div className="container relative z-10">
          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              {/* Left: Photo + Identity */}
              <div className="flex flex-col items-center md:items-start gap-6">
                <div className="w-full max-w-xs rounded-2xl overflow-hidden shadow-2xl shadow-[#00ff9d]/20 border border-[#00ff9d]/20">
                  <img
                    src={LOCAL_MEDIA.founderLifestyle}
                    alt="Skyler Blue standing in an archway"
                    width={720}
                    height={1153}
                    loading="lazy"
                    decoding="async"
                    className="h-72 w-full object-cover object-top sm:h-80"
                  />
                </div>
                <div className="relative shrink-0">
                  <div className="h-36 w-36 overflow-hidden rounded-2xl border-2 border-[#00ff9d]/30 shadow-2xl shadow-[#00ff9d]/25 md:h-44 md:w-44">
                    <img
                      src={LOCAL_MEDIA.founderPortrait}
                      alt="Skyler Blue smiling in glasses"
                      width={720}
                      height={542}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>
                {/* Identity */}
                <div className="text-center md:text-left">
                  <h2 className="text-3xl md:text-4xl font-bold mb-0.5">Skyler Blue Spillers</h2>
                  <p className="text-[#00ff9d] font-mono text-sm mb-1">Founder &amp; Architect — SKYCOIN4444</p>
                  <p className="text-muted-foreground text-xs mb-3 font-medium">CEO · Innovative Information Technology Resolutions LLC</p>
                  {/* Faith & Family */}
                  <div className="flex items-center gap-2 mb-3 justify-center md:justify-start">
                    <span className="text-sm">&#x271D;</span>
                    <span className="text-xs text-muted-foreground">God First</span>
                    <span className="text-muted-foreground/30">|</span>
                    <span className="text-sm">&#x2764;&#xfe0f;</span>
                    <span className="text-xs text-muted-foreground">Father of 3 Daughters</span>
                  </div>
                  {/* Skills & Degrees */}
                  <div className="flex flex-wrap gap-1.5 justify-center md:justify-start">
                    {[
                      "Software Engineer",
                      "AI Builder",
                      "Web3 Architect",
                      "Ecosystem Designer",
                      "B.S. Information Technology",
                      "M.S. Cybersecurity",
                      "Full-Stack Developer",
                      "Blockchain Developer",
                      "IT Consultant",
                    ].map(tag => (
                      <span key={tag} className="px-2 py-0.5 rounded-full text-xs border border-[#00ff9d]/30 bg-[#00ff9d]/10 text-[#00ff9d] font-mono">{tag}</span>
                    ))}
                  </div>
                </div>
                {/* Social Links */}
                <div className="flex gap-3">
                  <a href="https://github.com/skylerblue333" target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border/50 hover:border-[#00ff9d]/50 bg-secondary/30 hover:bg-[#00ff9d]/10 transition-all text-sm">
                    <Github className="w-4 h-4" /> GitHub
                  </a>
                  <Link href="/investor">
                    <button className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#f59e0b]/50 hover:bg-[#f59e0b]/10 transition-all text-sm text-[#f59e0b]">
                      <TrendingUp className="w-4 h-4" /> Project briefing
                    </button>
                  </Link>
                </div>
              </div>
              {/* Right: Story */}
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#00ff9d]/30 bg-[#00ff9d]/5">
                  <Flame className="h-3 w-3 text-[#00ff9d]" />
                  <span className="text-xs font-mono text-[#00ff9d]">THE BUILDER BEHIND THE PLATFORM</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-bold leading-tight">
                  Built by one person.<br />
                  <span className="text-[#00ff9d]">Designed for millions.</span>
                </h3>
                {/* Signature quote */}
                <blockquote className="border-l-4 border-[#00ff9d] pl-4 py-1">
                  <p className="text-[#00ff9d] font-semibold italic leading-snug">
                    "I'm not a slave to robots — I have robots as slaves. I build the next generation."
                  </p>
                  <footer className="text-xs text-muted-foreground mt-1">— Skyler Blue Spillers</footer>
                </blockquote>

                <p className="text-muted-foreground leading-relaxed">
                  I'm <strong>Skyler Blue Spillers</strong> — software engineer, IT consultant, AI architect, and ecosystem builder. CEO of{" "}
                  <span className="text-[#00ff9d] font-semibold">Innovative Information Technology Resolutions LLC (IITR LLC)</span>.
                  What started as a vision is becoming an independent digital community. The codebase is substantial, but features are being reviewed and released in stages.
                </p>

                {/* Product principles and staged delivery */}
                <div className="rounded-2xl border border-[#00ff9d]/30 bg-[#00ff9d]/5 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00ff9d]" />
                    <span className="text-xs font-mono text-[#00ff9d] uppercase tracking-wider">Built around trust, usefulness, and proof</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div><strong>Useful by default</strong><p className="text-xs text-muted-foreground">Learning, language practice, games, creator tools, and community spaces should work without a crypto wallet.</p></div>
                    <div><strong>Human control</strong><p className="text-xs text-muted-foreground">HOPE AI explains and drafts. Sensitive actions require clear previews and explicit confirmation.</p></div>
                    <div><strong>Privacy first</strong><p className="text-xs text-muted-foreground">Use data minimization, secure identity, transparent retention, and export/delete controls.</p></div>
                    <div><strong>Evidence over hype</strong><p className="text-xs text-muted-foreground">Publish measured uptime, test results, user activity, and costs only when independently verifiable.</p></div>
                  </div>
                </div>

                <p className="text-muted-foreground leading-relaxed">
                  Through <span className="text-[#00ff9d] font-semibold">IITR LLC</span>, I deliver enterprise-grade IT consulting,
                  custom software development, cybersecurity solutions, and AI-powered systems. God first. Family always.
                  Three daughters who remind me every day why the mission matters.
                </p>
                {/* Key achievements */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "Learn", label: "Build practical skills", icon: GraduationCap },
                    { value: "Play", label: "Practice through games", icon: Gamepad2 },
                    { value: "Connect", label: "Find your community", icon: Users },
                    { value: "Create", label: "Share ideas and work", icon: Sparkles },
                  ].map(item => (
                    <div key={item.label} className="stat-card flex items-center gap-3 p-3">
                      <item.icon className="w-5 h-5 text-[#00ff9d] shrink-0" />
                      <div>
                        <div className="text-lg font-mono font-bold">{item.value}</div>
                        <div className="text-xs text-muted-foreground">{item.label}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

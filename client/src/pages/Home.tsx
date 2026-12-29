import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { useEffect, useRef, useState } from "react";
import { LOCAL_MEDIA } from "@/lib/localMedia";
import { FirstTimePgpOnboarding } from "@/components/FirstTimePgpOnboarding";
import { AntiPhishingPrompt } from "@/components/AntiPhishingPrompt";
import { CharityBossGoalCard } from "@/components/CharityBossGoalCard";
import { MistakeJarQuickButton } from "@/components/MistakeJarQuickButton";
import { HomeLiveHero } from "@/components/HomeLiveHero";
import { MemeCoinTicker } from "@/components/MemeCoinTicker";
import { CommunityPotBar } from "@/components/CommunityPotBar";
import { WhileYouWereAwayDigest } from "@/components/WhileYouWereAwayDigest";
import { StreakVaultCard } from "@/components/StreakVaultClaimModal";
import { HomeCharityBotWidget } from "@/components/HomeCharityBotWidget";
import { HomeVoteCards } from "@/components/HomeVoteCards";
import { EcosystemDiagram } from "@/components/EcosystemDiagram";

function useCountUp(target: number, duration = 1500) {
  const [count, setCount] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  useEffect(() => {
    if (target === 0) return;
    startRef.current = null;
    const step = (ts: number) => {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      setCount(Math.floor(progress * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
      else setCount(target);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);
  return count;
}
import {
  Users,
  TrendingUp,
  Shield,
  Activity,
  Coins,
  Bot,
  Flame,
  Zap,
  Rocket,
  ExternalLink,
  Github,
  Globe,
  MessageSquare,
  GraduationCap,
  Gamepad2,
  MessageCircle,
  Sparkles,
  ArrowRight,
  Mic,
  Wallet,
  BarChart3,
  Heart,
  Brain,
  ShieldCheck,
  Radio,
} from "lucide-react";

const DEMO_COMMANDS = [
  "Teach me five useful Spanish phrases for travel",
  "Turn today's learning goal into a 10-minute challenge",
  "Help me write a thoughtful community introduction",
  "Explain how blockchain signatures work in simple terms",
  "Create a friendly quiz about American history",
  "Help me practice a conversation in French",
  "Summarize this idea and turn it into an action plan",
  "Recommend a fun logic game for a quick break",
];

export default function Home() {
  const [, navigate] = useLocation();
  const { data: stats, isLoading, isError: statsError, refetch: refetchStats } = trpc.platform.stats.useQuery();
  const [heroCommand, setHeroCommand] = useState("");
  const [demoIdx, setDemoIdx] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const heroInputRef = useRef<HTMLTextAreaElement>(null);

  // Cycle demo commands in placeholder
  useEffect(() => {
    const interval = setInterval(() => {
      setDemoIdx(i => (i + 1) % DEMO_COMMANDS.length);
    }, 3200);
    return () => clearInterval(interval);
  }, []);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = heroCommand.trim();
    if (!cmd) return;
    navigate(`/hope-ai?cmd=${encodeURIComponent(cmd)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleHeroSubmit(e as unknown as React.FormEvent);
    }
  };
  const membersCount = useCountUp(stats?.totalUsers || 0);
  const postsCount = useCountUp(stats?.totalPosts || 0);
  const communitiesCount = useCountUp(stats?.totalCommunities || 0);
  const onlineCount = useCountUp(stats?.onlineUsers || 0);
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-8">
      {/* ═══════════════════════════════════════════════════════════════
          HERO: LEARN. CREATE. CONNECT. PLAY.
          ═══════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden py-5 sm:py-8 md:py-10">
        <div className="absolute inset-0 cyber-grid opacity-10" />
        <div className="absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 opacity-[0.04] blur-[140px]" />

        <div className="container relative z-10 text-center">
          <AntiPhishingPrompt />
          <FirstTimePgpOnboarding />
          <div className="mb-5 flex justify-center">
            <div className="status-chip font-mono tracking-[0.16em]">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
              Independent build · Early access
            </div>
          </div>

          <h1 className="mb-3 text-[2rem] font-semibold tracking-tight text-white sm:text-4xl md:text-6xl">
            SKYCOIN4444
          </h1>

          <p className="mb-2 text-lg font-medium text-slate-200 md:text-xl">
            Learn More. Make More. Find Your People.
          </p>
          <p className="mb-5 text-sm text-muted-foreground">
            By Skyler Spillers
          </p>

          <div className="mx-auto mb-6 max-w-2xl">
            <p className="mb-3 text-xl font-semibold leading-snug text-white md:text-2xl">
              A digital playground where curiosity turns into progress
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
              Explore learning, games, creator communities, stored video rooms, and HOPE AI.
              Payments, token functions, and AI actions stay disabled until they are tested and clearly explained.
            </p>
          </div>
          <HomeLiveHero />
          <MemeCoinTicker />
          <HomeVoteCards />
          <div className="mx-auto mb-6 max-w-5xl space-y-2">
            <CommunityPotBar compact />
            <p className="text-center text-[11px] text-slate-400">Impact Points are community recognition. Actual donations are made by the company. Not tax-deductible.</p>
          </div>
          {/* ═══ LIVE COMMAND SUBMISSION BAR ═══ */}
          <div className="max-w-3xl mx-auto mb-8">
            <form onSubmit={handleHeroSubmit} className="group">
              <div
                className="relative rounded-2xl border-2 border-[#00ff9d]/40 bg-black/60 backdrop-blur-xl shadow-2xl transition-all duration-300 hover:border-[#00ff9d]/70 focus-within:border-[#00ff9d] cursor-text overflow-hidden"
                style={{ boxShadow: '0 0 40px rgba(0, 255, 157, 0.15), 0 0 80px rgba(0, 255, 157, 0.08)' }}
                onClick={() => heroInputRef.current?.focus()}
              >
                {/* Top label bar */}
                <div className="flex items-center gap-2 px-4 pt-3 pb-2 border-b border-white/5">
                  <div className="w-6 h-6 rounded-md bg-[#00ff9d] flex items-center justify-center flex-shrink-0">
                    <Brain className="w-3.5 h-3.5 text-[#07090d]" />
                  </div>
                  <span className="text-xs font-mono text-[#00ff9d] uppercase tracking-widest font-semibold">Hope AI — Command Terminal</span>
                  <span className="ml-auto text-[10px] text-white/30 font-mono hidden sm:block">Shift+Enter for new line · Enter to execute</span>
                </div>
                {/* Textarea input */}
                <div className="flex gap-3 px-4 py-3">
                  <span className="text-[#00ff9d] font-mono text-xl select-none mt-1">&gt;</span>
                  <textarea
                    ref={heroInputRef}
                    rows={2}
                    value={heroCommand}
                    onChange={e => { setHeroCommand(e.target.value); setIsTyping(true); }}
                    onBlur={() => setIsTyping(false)}
                    onKeyDown={handleKeyDown}
                    placeholder={isTyping ? '' : DEMO_COMMANDS[demoIdx]}
                    aria-label="HOPE AI command"
                    className="flex-1 bg-transparent text-white text-base md:text-lg font-mono placeholder:text-white/25 outline-none border-none focus:ring-0 resize-none leading-relaxed min-h-[72px]"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                {/* Quick command chips */}
                <div className="flex flex-wrap gap-1.5 px-4 pb-3 border-t border-white/5 pt-2">
                  {[
                    { label: "🌎 Practice Spanish", cmd: "Teach me five useful Spanish phrases for travel" },
                    { label: "🧠 Quick quiz", cmd: "Create a five-question science quiz for me" },
                    { label: "🎮 Find a game", cmd: "Recommend a fun logic game for a quick break" },
                    { label: "✍️ Create a post", cmd: "Help me write a positive community introduction" },
                    { label: "🤖 Ask HOPE", cmd: "Explain a difficult topic in simple steps" },
                    { label: "🎙️ Plan a room", cmd: "Help me plan a welcoming stored discussion room" },
                    { label: "📚 Study plan", cmd: "Build me a 15-minute daily learning plan" },
                    { label: "💡 Brainstorm", cmd: "Help me turn an idea into a practical project" },
                  ].map(chip => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => { setHeroCommand(chip.cmd); heroInputRef.current?.focus(); }}
                      className="text-[11px] font-mono px-3 py-1.5 rounded-full border border-[#00ff9d]/25 text-[#00ff9d]/80 hover:border-[#00ff9d]/70 hover:text-[#00ff9d] hover:bg-[#00ff9d]/10 transition-all duration-150 cursor-pointer active:scale-95"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                {/* Submit row */}
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 bg-white/[0.02]">
                  <span className="text-[10px] text-white/50 font-mono">HOPE AI preview · Review suggestions before taking action</span>
                  <Button
                    type="submit"
                    className="bg-[#00ff9d] text-[#07090d] font-bold gap-2 px-6 h-10 rounded-xl text-sm"
                    disabled={!heroCommand.trim()}
                  >
                    <Zap className="w-4 h-4" />
                    Execute Command
                  </Button>
                </div>
              </div>
            </form>
          </div>

          <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg" className="h-11 rounded-xl bg-cyan-500 px-6 text-sm font-semibold text-slate-950 hover:bg-cyan-400" data-testid="home-signup-cta">
                Sign Up
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/game/blackjack">
              <Button size="lg" className="h-11 rounded-xl bg-amber-300 px-6 text-sm font-semibold text-slate-950 hover:bg-amber-200" data-testid="home-blackjack-cta">
                Play Blackjack
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/explore">
              <Button size="lg" className="h-11 rounded-xl bg-cyan-500 px-6 text-sm font-semibold text-slate-950 hover:bg-cyan-400">
                Explore
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/social">
              <Button size="lg" variant="outline" className="h-11 rounded-xl border-white/15 px-5 text-sm font-semibold text-white hover:bg-white/5">
                Social
              </Button>
            </Link>
            <Link href="/system-status">
              <Button size="lg" variant="outline" className="h-11 rounded-xl border-white/15 px-5 text-sm font-semibold text-white hover:bg-white/5">
                System Status
              </Button>
            </Link>
            <Link href="/about">
              <Button size="lg" variant="ghost" className="h-11 rounded-xl px-5 text-sm font-semibold text-slate-300 hover:text-white">
                About
              </Button>
            </Link>
            <MistakeJarQuickButton />
          </div>
          <p className="mb-8 text-xs text-slate-500">No purchase required · No promised token rewards</p>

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

          <div className="mx-auto mb-8 max-w-3xl text-left">
            <CharityBossGoalCard />
          </div>
          <HomeCharityBotWidget />

          {/* Platform counts from the database. These are not live market figures. */}
          <p className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Platform counts</p>
          {statsError && (
            <p className="mb-3 text-sm text-amber-200">
              Platform counts could not load.
              <button type="button" className="ml-2 underline" onClick={() => { void refetchStats(); }}>Retry</button>
            </p>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="stat-card">
              <Users className="w-5 h-5 text-[#00ff9d] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold">
                {isLoading ? <span className="skeleton mx-auto block h-8 w-16" /> : statsError ? "—" : membersCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Members</div>
            </div>
            <div className="stat-card">
              <MessageSquare className="w-5 h-5 text-[#f59e0b] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold">
                {isLoading ? <span className="skeleton mx-auto block h-8 w-16" /> : statsError ? "—" : postsCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Posts</div>
            </div>
            <div className="stat-card">
              <Globe className="w-5 h-5 text-[oklch(0.7_0.2_200)] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold">
                {isLoading ? <span className="skeleton mx-auto block h-8 w-16" /> : statsError ? "—" : communitiesCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Communities</div>
            </div>
            <div className="stat-card">
              <Activity className="w-5 h-5 text-[oklch(0.8_0.15_90)] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold flex items-center justify-center gap-1.5">
                {isLoading ? <span className="skeleton mx-auto block h-8 w-16" /> : statsError ? "—" : onlineCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Stored sessions</div>
            </div>
          </div>
        </div>
      </section>

      <WhileYouWereAwayDigest />
      <section className="container relative z-10 mx-auto mb-8 max-w-5xl px-4">
        <StreakVaultCard />
      </section>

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

      {/* ═══════════════════════════════════════════════════════════════
          PLATFORM WALKTHROUGH — How It Works
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50">
        <div className="container">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#00ff9d]/30 bg-[#00ff9d]/5 mb-4">
              <Rocket className="h-3 w-3 text-[#00ff9d]" />
              <span className="text-xs font-mono text-[#00ff9d]">PLATFORM WALKTHROUGH</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-mono text-[#00ff9d]">
              How <span className="text-[#00ff9d]">SKYCOIN4444</span> Works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Start with one useful activity. Explore the rest as each experience is tested and released.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto mb-12">
            {[
              {
                step: "01",
                icon: Globe,
                title: "Discover",
                subtitle: "Feed Layer",
                desc: "Explore community posts, creator ideas, and interest-based conversations. Feed controls and moderation are part of the staged rollout.",
                href: "/social",
                color: "#00ff9d",
              },
              {
                step: "02",
                icon: MessageSquare,
                title: "Execute",
                subtitle: "Chat OS Layer",
                desc: "Ask HOPE to explain, brainstorm, practice, or draft. The assistant must show a preview and ask before any consequential action.",
                href: "/chat",
                color: "#f59e0b",
              },
              {
                step: "03",
                icon: Wallet,
                title: "Earn",
                subtitle: "Economy Layer",
                desc: "Try learning goals, creator tools, and community challenges. Any points shown are in-app concepts, not money or investment returns.",
                href: "/wallet",
                color: "oklch(0.8_0.15_90)",
              },
              {
                step: "04",
                icon: Users,
                title: "Connect",
                subtitle: "Identity Layer",
                desc: "Set up a profile, discover communities, practice languages, and control what information you share.",
                href: "/profile",
                color: "oklch(0.7_0.2_200)",
              },
            ].map((step) => (
              <Link key={step.step} href={step.href}>
                <div className="stat-card group hover:border-[#00ff9d]/50 transition-all duration-300 cursor-pointer h-full flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-4xl font-mono font-bold opacity-10 group-hover:opacity-20 transition-opacity" style={{color: `var(--accent, ${step.color})`}}>{step.step}</span>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background: `${step.color}20`}}>
                      <step.icon className="w-5 h-5" style={{color: step.color}} />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-0.5 group-hover:text-[#00ff9d] transition-colors">{step.title}</h3>
                  <p className="text-xs font-mono text-muted-foreground mb-3">{step.subtitle}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed flex-1">{step.desc}</p>
                  <div className="flex items-center gap-1 mt-4 text-xs text-muted-foreground group-hover:text-[#00ff9d] transition-colors">
                    Explore <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {/* Value Features Showcase */}
          <div className="grid md:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {[
              { icon: Bot, title: "HOPE AI Companion", desc: "Get explanations, brainstorm ideas, practice skills, and turn goals into clear next steps. External actions require your review and explicit approval.", href: "/hope-ai" },
              { icon: Coins, title: "Transparent Digital Economy", desc: "Explore the product's planned points and wallet concepts. No token value, yield, custody, or live trading is represented as available without verified integrations.", href: "/wallet" },
              { icon: Heart, title: "AI-Powered Dating", desc: "Compatibility engine with relationship graph visualization, energy lines, and AI icebreakers — not just swipe cards.", href: "/match-space" },
              { icon: Mic, title: "Voice Navigation", desc: "Explore voice navigation where supported. Commands and device compatibility are still being tested.", href: "/voice-commands" },
              { icon: Shield, title: "Trust & Safety", desc: "The product roadmap prioritizes reporting, blocking, moderation, abuse prevention, and transparent account controls.", href: "/trust-system" },
              { icon: BarChart3, title: "Creator Tools", desc: "A developing toolkit for publishing, community building, and understanding audience engagement. Paid features are not enabled by default.", href: "/creator" },
            ].map(feat => (
              <Link key={feat.title} href={feat.href}>
                <div className="stat-card group hover:border-[#00ff9d]/50 transition-all duration-300 cursor-pointer">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#00ff9d]/10 flex items-center justify-center shrink-0 group-hover:bg-[#00ff9d]/20 transition-colors">
                      <feat.icon className="w-4 h-4 text-[#00ff9d]" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm mb-1 group-hover:text-[#00ff9d] transition-colors">{feat.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          EXPLORE THE ECOSYSTEM — staged experiences, not availability claims
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#00ff9d]/[0.03] via-transparent to-[#00ff9d]/[0.03]" />
        <div className="container relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#00ff9d]/30 bg-[#00ff9d]/5 mb-4">
              <Sparkles className="h-3 w-3 text-[#00ff9d]" />
              <span className="text-xs font-mono text-[#00ff9d]">EXPLORE THE ECOSYSTEM</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-mono text-[#00ff9d]">
              One place for <span className="text-[#00ff9d]">curiosity and community</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              These are the product areas being developed. Availability varies; preview labels are not claims of production readiness.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {[
              { icon: Brain, title: "HOPE AI", desc: "A helpful tutor and creative partner for explanations, ideas, study plans, and drafts.", href: "/hope-ai", tag: "AI companion" },
              { icon: GraduationCap, title: "Sky School", desc: "Short lessons, quizzes, skill paths, and progress you can build at your own pace.", href: "/school", tag: "Learning" },
              { icon: Gamepad2, title: "Quick Play & Arcade", desc: "Casual skill games with daily seeds, plus the featured blackjack table. Guests can play without signing in.", href: "/play", tag: "Play" },
              { icon: MessageCircle, title: "Social Communities", desc: "Share ideas, follow topics, meet people, and take part in welcoming groups.", href: "/community", tag: "Connect" },
              { icon: Globe, title: "Language Exchange", desc: "Practice real conversations, learn useful phrases, and connect across languages.", href: "/language-partners", tag: "Languages" },
              { icon: Radio, title: "Stored rooms", desc: "A developing space for stored stream records, community conversations, and scheduled events. Live ingest stays unpublished.", href: "/live", tag: "Stored" },
            ].map((item) => (
              <Link key={item.title} href={item.href}>
                <div className="group stat-card h-full flex flex-col cursor-pointer hover:border-[#00ff9d]/50 transition-all duration-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#00ff9d]/10 group-hover:bg-[#00ff9d]/20 transition-colors">
                      <item.icon className="w-5 h-5 text-[#00ff9d]" />
                    </div>
                    <span className="text-[10px] font-mono px-2 py-1 rounded-full border border-border/60 text-muted-foreground">{item.tag}</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 group-hover:text-[#00ff9d] transition-colors">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed flex-1">{item.desc}</p>
                  <div className="flex items-center gap-1 mt-4 text-xs text-muted-foreground group-hover:text-[#00ff9d] transition-colors">
                    Explore area <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          VOICE COMMANDS + CAPABILITIES
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50">
        <div className="container">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-6">
            {/* Voice Commands */}
            <div className="stat-card p-8">
              <div className="flex items-center gap-3 mb-6">
                <Mic className="w-7 h-7 text-[#00ff9d]" />
                <Link href="/voice-commands"><h3 className="text-xl font-bold hover:text-primary transition-colors cursor-pointer">Voice Commands →</h3></Link>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Voice navigation is an evolving feature. Try supported commands in the preview; availability varies by page and device.
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  "Open Sky School",
                  "Practice Spanish",
                  "Start a quick quiz",
                  "Find a logic game",
                  "Open community feed",
                  "Show upcoming live events",
                  "Draft a community post",
                  "Explain this lesson",
                  "Find a language partner",
                  "Open my profile",
                ].map((cmd) => (
                  <div key={cmd} className="flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="text-[#00ff9d] font-mono shrink-0">&gt;</span>
                    <span className="text-muted-foreground italic truncate">{cmd}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs text-muted-foreground mt-2">Command coverage is being tested and expanded.</div>
            </div>

            {/* Platform Status */}
            <div className="stat-card p-8">
              <div className="flex items-center gap-3 mb-6">
                <Activity className="w-7 h-7 text-[#00ff9d]" />
                <Link href="/system-status"><h3 className="text-xl font-bold hover:text-primary transition-colors cursor-pointer">Release Readiness →</h3></Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { label: "Product status", status: "EARLY ACCESS" },
                  { label: "Authentication", status: "CONFIGURATION REQUIRED" },
                  { label: "PGP identity", status: "GATED BY DEFAULT" },
                  { label: "AI provider", status: "KEY REQUIRED" },
                  { label: "Payments", status: "DISABLED BY DEFAULT" },
                  { label: "Crypto features", status: "REVIEW REQUIRED" },
                  { label: "Security audit", status: "NOT YET VERIFIED" },
                  { label: "Production launch", status: "NOT YET APPROVED" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/5">
                    <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                    <span className="text-xs text-muted-foreground truncate">{item.label}</span>
                    <span className="text-[10px] font-mono font-bold text-amber-300 ml-auto shrink-0">{item.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          LIVE RESOURCES — status and flagship repository
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 font-mono text-[#00ff9d]">
              Live <span className="text-[#00ff9d]">Resources</span>
            </h2>
            <p className="text-muted-foreground">
              Check local service status and the flagship source repository.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto">
            <Link href="/status" className="stat-card group hover:border-[#00ff9d]/50 transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#00ff9d]/10 flex items-center justify-center shrink-0 group-hover:bg-[#00ff9d]/20 transition-colors">
                <Globe className="w-6 h-6 text-[#00ff9d]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold">System Status</div>
                <div className="text-sm text-muted-foreground">Local health, readiness, and honest service notes</div>
              </div>
            </Link>

            <a href="https://github.com/blueskyler-a444a/production-skycoin4444" target="_blank" rel="noopener noreferrer" className="stat-card group hover:border-[#00ff9d]/50 transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#f59e0b]/10 flex items-center justify-center shrink-0 group-hover:bg-[#f59e0b]/20 transition-colors">
                <Github className="w-6 h-6 text-[#f59e0b]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold flex items-center gap-2">Source repository <ExternalLink className="w-3 h-3 text-muted-foreground" /></div>
                <div className="text-sm text-muted-foreground">blueskyler-a444a/production-skycoin4444</div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          FINAL CTA
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-24 border-t border-border/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[#00ff9d]/[0.03] to-transparent" />
        <div className="container text-center relative z-10">
          <Rocket className="w-10 h-10 text-[#00ff9d] mx-auto mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold mb-4 font-mono text-[#00ff9d]">
            A Better Digital <span className="text-[#00ff9d]">Community Starts Here</span>.
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-4">
            Explore the early build, share feedback, and help shape what becomes useful next.
          </p>
          <p className="text-sm font-mono text-[#00ff9d] mb-10">
            🚀 One Platform. One Ecosystem. Unlimited Potential.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/ecosystem">
              <Button size="lg" className="bg-[#00ff9d] hover:bg-[#00cc7a] text-black font-semibold gap-2 h-12 px-8">
                <Sparkles className="w-5 h-5" />
                Enter the Platform
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>

            <Link href="/wallet">
              <Button size="lg" variant="ghost" className="text-muted-foreground hover:text-foreground gap-2 h-12 px-8">
                <TrendingUp className="w-5 h-5" />
                Wallet preview
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

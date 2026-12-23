import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import { useEffect, useRef, useState } from "react";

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
  Store,
  Vote,
  Flame,
  Lock,
  Code2,
  Monitor,
  Server,
  FileCode,
  CheckCircle2,
  Zap,
  Diamond,
  Rocket,
  ExternalLink,
  Github,
  Download,
  Globe,
  MessageSquare,
  GraduationCap,
  Gamepad2,
  MessageCircle,
  Building2,
  Sparkles,
  ArrowRight,
  Mic,
  Wallet,
  BarChart3,
  Trophy,
  Heart,
  Layers,
  Crown,
  Target,
  DollarSign,
  Star,
  Brain,
  RefreshCw,
  ShieldCheck,
  Map,
  Key,
  Radio,
  Cpu,
  Terminal,
  Wrench,
  Settings,
} from "lucide-react";

const MODULES = [
  { icon: Bot, name: "HopeAI Engineer", desc: "Real-time code generation with LLM, security audits, debugging", href: "/ai-engineer", accent: "cyan" },
  { icon: GraduationCap, name: "Sky School", desc: "100+ AI-powered courses, certifications, personalized learning", href: "/school", accent: "purple" },
  { icon: Gamepad2, name: "Arcade", desc: "5 playable games with crypto rewards and charity donations", href: "/arcade", accent: "green" },
  { icon: Vote, name: "Governance DAO", desc: "Community voting, proposals, treasury allocation", href: "/governance", accent: "blue" },
  { icon: Heart, name: "Charity", desc: "Transparent campaigns, direct donations, impact tracking", href: "/charity", accent: "pink" },
  { icon: Store, name: "Marketplace", desc: "NFT trading, multi-token payments, escrow protection", href: "/marketplace", accent: "yellow" },
  { icon: TrendingUp, name: "Day Trading", desc: "Real-time trading, 5 AI bot strategies, advanced charting", href: "/trading", accent: "green" },
  { icon: MessageCircle, name: "Social Media", desc: "Content feeds, creator profiles, reputation system", href: "/social", accent: "cyan" },
  { icon: BarChart3, name: "Analytics", desc: "Live metrics, AI-powered insights, growth tracking", href: "/analytics", accent: "purple" },
  { icon: Trophy, name: "Leaderboards", desc: "Real-time rankings, NFT achievements, gamification", href: "/leaderboards", accent: "yellow" },
  { icon: Wallet, name: "Crypto Wallet", desc: "6-token system, MetaMask + WalletConnect integration", href: "/crypto", accent: "blue" },
  { icon: Shield, name: "Security", desc: "Enterprise WAF, rate limiting, audit logging", href: "/admin", accent: "green" },
  // Phase 17-22 — AI OS Layer
  { icon: MessageSquare, name: "Chat OS", desc: "AI command terminal — type any request, get real results instantly", href: "/chat", accent: "purple" },
  { icon: Bot, name: "AI Agent Market", desc: "Pay-per-use AI agents: Logo Designer, Gig Finder, Resume Builder, Growth AI", href: "/ai-agents", accent: "cyan" },
  { icon: Brain, name: "AI Personas", desc: "Living world engine — AI social actors with memory, goals, relationships", href: "/ai-personas", accent: "pink" },
  { icon: RefreshCw, name: "Retention Engine", desc: "Daily loop, sticky features, viral sharing, D1/D7/D30 metrics", href: "/retention-engine", accent: "green" },
  { icon: Shield, name: "Trust & Safety", desc: "Trust scores, fraud detection, RBAC, moderation pipeline", href: "/trust-system", accent: "red" },
  { icon: ShieldCheck, name: "Defensibility", desc: "8-layer moat: data, action lock-in, creator economy, AI personalization", href: "/defensibility", accent: "blue" },
  { icon: Server, name: "System Architecture", desc: "Production infrastructure, scaling strategy, service topology", href: "/system-architecture", accent: "cyan" },
  { icon: Target, name: "GTM Strategy", desc: "Revenue model, growth channels, unit economics, milestones", href: "/gtm-strategy", accent: "orange" },
  { icon: Map, name: "Build Roadmap", desc: "Phase 29 build order: Foundation → Chat → AI → Actions → Economy", href: "/build-roadmap", accent: "yellow" },
  { icon: DollarSign, name: "Pricing Engine", desc: "Action price matrix, value gap engine, AI upsell, conversion triggers", href: "/pricing-engine", accent: "green" },
  { icon: Wallet, name: "Payment Infra", desc: "Wallet system, action billing, escrow, Stripe integration, cost tracking", href: "/payment-infra", accent: "purple" },
  // Phase 11-12 — Sovereign Network
  { icon: Key, name: "Decentralized ID", desc: "Self-sovereign identity, verifiable credentials, zero-knowledge proofs", href: "/decentralized-identity", accent: "yellow" },
  { icon: Vote, name: "Token Governance", desc: "DAO proposals, on-chain voting, treasury management", href: "/token-governance", accent: "blue" },
  { icon: Globe, name: "Cross-Chain Bridge", desc: "Multi-chain interoperability: ETH, MATIC, BNB, SKY", href: "/cross-chain", accent: "cyan" },
  { icon: Code2, name: "Protocol Layer", desc: "Open API, SDK, webhooks, developer tools", href: "/protocol-layer", accent: "green" },
  { icon: ShieldCheck, name: "Security & Compliance", desc: "Auth hardening, fraud detection, rate limits, audit logs, trust scores", href: "/security-compliance", accent: "red" },
  { icon: Heart, name: "ShadowMatch Dating", desc: "AI-ranked matches, compatibility scores, icebreakers, boost monetization", href: "/dating", accent: "pink" },
  { icon: Brain, name: "AI Matchmaker", desc: "Compatibility intelligence engine, behavior predictions, relationship roadmap", href: "/dating/matchmaker", accent: "purple" },
  { icon: Crown, name: "Dating Premium", desc: "Boosts, super likes, AI profile optimizer, priority queue", href: "/dating/premium", accent: "yellow" },
  { icon: Layers, name: "Master Architecture", desc: "Phase 43 one-glance system blueprint: all layers, flows, and principles", href: "/master-architecture", accent: "cyan" },
  // Ambient OS Visual Layer
  { icon: Radio, name: "Ambient Feed", desc: "Feed as living environment — floating post objects, AI highlights, trending energy", href: "/ambient-feed", accent: "cyan" },
  { icon: Globe, name: "Entity Profile", desc: "Profile as floating entity node — hover intelligence panel, trust overlay, earnings graph", href: "/entity-profile/me", accent: "purple" },
  { icon: Heart, name: "Match Space", desc: "Dating as Match Space — relationship graph with energy lines + swipe card view toggle", href: "/match-space", accent: "pink" },
  { icon: Brain, name: "World Brain", desc: "AI as ambient World Brain — context-aware suggestions, action cost/impact/result preview", href: "/world-brain", accent: "purple" },
  { icon: Zap, name: "Action Objects", desc: "Actions as floating objects — cost→impact→result preview, income flow, live balance overlay", href: "/actions", accent: "green" },
  // Universe scaffold
  { icon: Cpu, name: "Simulation Engine", desc: "Rule-based world loop — entity system, event generation, self-generating feed", href: "/world-brain", accent: "cyan" },
  // Unhidden Mode sub-pages
  { icon: DollarSign, name: "Economy Control", desc: "Platform revenue, fee controls, treasury, token supply management", href: "/economy-control", accent: "green" },
  { icon: Brain, name: "HOPE AI Control", desc: "AI agent management, ethics controls, training pipeline, deployment dashboard", href: "/hope-ai", accent: "purple" },
  { icon: Terminal, name: "Unhidden Interface", desc: "Raw API console, event log, DB inspector, system state viewer", href: "/unhidden-interface", accent: "cyan" },
  { icon: Wrench, name: "Power User Tools", desc: "Keyboard shortcuts, bulk actions, data export, feature flags, dev tools", href: "/power-tools", accent: "orange" },
  { icon: Mic, name: "Voice Navigation", desc: "Ambient voice-to-navigate — 33 commands, works on every page", href: "/unhidden", accent: "pink" },
];

const TOKENS = [
  { symbol: "SKY4", name: "SKYCOIN4444", purpose: "In-app progress concept", emoji: "🪙", role: "core", genesis: false, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { symbol: "XP", name: "Experience", purpose: "Learning and participation", emoji: "⭐", role: "progression", genesis: false, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  { symbol: "CREATOR", name: "Creator", purpose: "Creative contribution concept", emoji: "🎨", role: "creator", genesis: false, color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
  { symbol: "GOLD", name: "Gold", purpose: "Premium access concept", emoji: "👑", role: "premium", genesis: false, color: "text-yellow-500", bg: "bg-yellow-600/10", border: "border-yellow-600/20" },
];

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
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { data: stats, isLoading } = trpc.platform.stats.useQuery();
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
    <div className="min-h-screen">
      {/* ═══════════════════════════════════════════════════════════════
          HERO: LEARN. CREATE. CONNECT. PLAY.
          ═══════════════════════════════════════════════════════════════ */}
      <section className="relative py-24 md:py-32 overflow-hidden">
        <div className="absolute inset-0 cyber-grid opacity-20" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] rounded-full bg-[oklch(0.72_0.28_305)] opacity-[0.04] blur-[180px]" />
        <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-[oklch(0.72_0.28_340)] opacity-[0.03] blur-[120px]" />

        <div className="container relative z-10 text-center">
          {/* Independent product status — no implied third-party endorsement. */}
          <div className="mb-6 flex justify-center">
            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full border border-cyan-500/30 bg-cyan-500/10">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-cyan-200 text-xs font-bold tracking-widest uppercase">Independent build · Early access</span>
              <span className="w-px h-4 bg-cyan-500/30" />
              <span className="text-xs text-white/60">Learn · Create · Connect · Play</span>
            </div>
          </div>

          {/* Status Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[oklch(0.72_0.28_305)]/30 bg-[oklch(0.72_0.28_305)]/10 text-[oklch(0.72_0.28_305)] text-sm font-mono mb-8 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-[oklch(0.72_0.28_305)]" />
            BUILT IN PUBLIC &middot; COMMUNITY FIRST &middot; EARLY ACCESS
          </div>

          {/* Main Title */}
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-4">
            <span className="text-rainbow">SKYCOIN4444</span>
          </h1>

          {/* Tagline */}
          <p className="text-xl md:text-2xl font-medium mb-2 desc-metallic">
            Learn More. Make More. Find Your People.
          </p>
          <p className="text-sm text-muted-foreground font-mono mb-6">
            By Skyler Spillers
          </p>

          {/* YC-Ready Positioning */}
          <div className="max-w-3xl mx-auto mb-4">
            <p className="text-2xl md:text-3xl font-bold text-white/90 leading-tight mb-3">
              A digital playground where{" "}
              <span className="text-gradient">curiosity turns into progress</span>
            </p>
            <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
              Explore bite-sized learning, friendly games, creator communities, language practice, live experiences, and HOPE AI.
              SKYCOIN4444 is an independent project bringing useful digital experiences together in one welcoming place.
              Features are released in stages; payments, token functions, and AI actions stay disabled until they are tested and clearly explained.
            </p>
          </div>
          {/* ═══ LIVE COMMAND SUBMISSION BAR ═══ */}
          <div className="max-w-3xl mx-auto mb-8">
            <form onSubmit={handleHeroSubmit} className="group">
              <div
                className="relative rounded-2xl border-2 border-[oklch(0.72_0.28_305)]/40 bg-black/60 backdrop-blur-xl shadow-2xl transition-all duration-300 hover:border-[oklch(0.72_0.28_305)]/70 focus-within:border-[oklch(0.72_0.28_305)] cursor-text overflow-hidden"
                style={{ boxShadow: '0 0 40px oklch(0.72 0.28 305 / 0.15), 0 0 80px oklch(0.72 0.28 305 / 0.08)' }}
                onClick={() => heroInputRef.current?.focus()}
              >
                {/* Top label bar */}
                <div className="flex items-center gap-2 px-4 pt-3 pb-2 border-b border-white/5">
                  <div className="w-6 h-6 rounded-md gradient-psychedelic flex items-center justify-center flex-shrink-0">
                    <Brain className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span className="text-xs font-mono text-[oklch(0.72_0.28_305)] uppercase tracking-widest font-semibold">Hope AI — Command Terminal</span>
                  <span className="ml-auto text-[10px] text-white/30 font-mono hidden sm:block">Shift+Enter for new line · Enter to execute</span>
                </div>
                {/* Textarea input */}
                <div className="flex gap-3 px-4 py-3">
                  <span className="text-[oklch(0.72_0.28_305)] font-mono text-xl select-none mt-1">&gt;</span>
                  <textarea
                    ref={heroInputRef}
                    rows={3}
                    value={heroCommand}
                    onChange={e => { setHeroCommand(e.target.value); setIsTyping(true); }}
                    onBlur={() => setIsTyping(false)}
                    onKeyDown={handleKeyDown}
                    placeholder={isTyping ? '' : DEMO_COMMANDS[demoIdx]}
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
                    { label: "🎙️ Join live", cmd: "Help me plan a welcoming live discussion" },
                    { label: "📚 Study plan", cmd: "Build me a 15-minute daily learning plan" },
                    { label: "💡 Brainstorm", cmd: "Help me turn an idea into a practical project" },
                  ].map(chip => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => { setHeroCommand(chip.cmd); heroInputRef.current?.focus(); }}
                      className="text-[10px] font-mono px-3 py-1.5 rounded-full border border-[oklch(0.72_0.28_305)]/25 text-[oklch(0.72_0.28_305)]/80 hover:border-[oklch(0.72_0.28_305)]/70 hover:text-[oklch(0.72_0.28_305)] hover:bg-[oklch(0.72_0.28_305)]/10 transition-all duration-150 cursor-pointer active:scale-95"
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
                    className="gradient-psychedelic text-white font-bold gap-2 px-6 h-10 rounded-xl text-sm"
                    disabled={!heroCommand.trim()}
                  >
                    <Zap className="w-4 h-4" />
                    Execute Command
                  </Button>
                </div>
              </div>
            </form>
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap justify-center gap-3 mb-6">
            <div className="flex flex-col items-center gap-1">
              <a href={getLoginUrl()}>
                <Button size="lg" className="bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-bold gap-2 h-14 px-8 shadow-xl text-base rounded-2xl" style={{ boxShadow: '0 0 30px oklch(0.8 0.2 80 / 0.4)' }}>
                  <Zap className="w-5 h-5" />
                  Join the Early Community
                </Button>
              </a>
              <p className="text-xs text-white/50 font-mono">No purchase required · No promised token rewards</p>
            </div>
            <Link href="/hope-ai">
              <Button size="lg" className="gradient-psychedelic text-white font-bold gap-2 h-12 px-7 shadow-lg" style={{ boxShadow: 'var(--shadow-glow-purple)' }}>
                <Brain className="w-5 h-5" />
                Talk to Hope AI
              </Button>
            </Link>
            <Link href="/ecosystem">
              <Button size="lg" className="bg-[oklch(0.72_0.28_305)] hover:bg-[oklch(0.65_0.28_305)] text-black font-semibold gap-2 h-12 px-6">
                <Rocket className="w-5 h-5" />
                Explore Ecosystem
              </Button>
            </Link>
            <Link href="/school">
              <Button size="lg" variant="outline" className="border-[oklch(0.72_0.28_305)]/50 text-[oklch(0.72_0.28_305)] hover:bg-[oklch(0.72_0.28_305)]/10 gap-2 h-12 px-6">
                <GraduationCap className="w-5 h-5" />
                Start Learning
              </Button>
            </Link>
            <Link href="/investor">
              <Button size="lg" variant="outline" className="border-[oklch(0.72_0.28_340)]/50 text-[oklch(0.72_0.28_340)] hover:bg-[oklch(0.72_0.28_340)]/10 gap-2 h-12 px-6">
                <TrendingUp className="w-5 h-5" />
                Project briefing
              </Button>
            </Link>
            <Link href="/proof-vault">
              <Button size="lg" variant="ghost" className="text-muted-foreground hover:text-foreground gap-2 h-12 px-6">
                <Shield className="w-5 h-5" />
                View Proof
              </Button>
            </Link>
          </div>

          {/* Live Platform Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="stat-card">
              <Users className="w-5 h-5 text-[oklch(0.72_0.28_305)] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold">
                {isLoading ? <span className="animate-pulse">...</span> : membersCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Members</div>
            </div>
            <div className="stat-card">
              <MessageSquare className="w-5 h-5 text-[oklch(0.72_0.28_340)] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold">
                {isLoading ? <span className="animate-pulse">...</span> : postsCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Posts</div>
            </div>
            <div className="stat-card">
              <Globe className="w-5 h-5 text-[oklch(0.7_0.2_200)] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold">
                {isLoading ? <span className="animate-pulse">...</span> : communitiesCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Communities</div>
            </div>
            <div className="stat-card">
              <Activity className="w-5 h-5 text-[oklch(0.8_0.15_90)] mx-auto mb-2" />
              <div className="text-2xl md:text-3xl font-mono font-bold flex items-center justify-center gap-1.5">
                {isLoading ? <span className="animate-pulse">...</span> : onlineCount.toLocaleString()}
                {!isLoading && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />}
              </div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Online Now</div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          ABOUT SKYLER SPILLERS — Founder Story
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.72_0.28_305)]/[0.03] via-transparent to-[oklch(0.72_0.28_340)]/[0.03]" />
        <div className="container relative z-10">
          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              {/* Left: Photo + Identity */}
              <div className="flex flex-col items-center md:items-start gap-6">
                {/* Tesla / Lifestyle Photo */}
                <div className="w-full max-w-xs rounded-2xl overflow-hidden shadow-2xl shadow-[oklch(0.72_0.28_305)]/20 border border-[oklch(0.72_0.28_305)]/20">
                  <img
                    src="/manus-storage/skyler-tesla_b5964549.png"
                    alt="Skyler Blue Spillers — Tesla"
                    className="w-full h-52 object-cover object-center"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                      const fallback = event.currentTarget.nextElementSibling as HTMLElement | null;
                      if (fallback) fallback.hidden = false;
                    }}
                  />
                  <div hidden className="flex h-52 items-center justify-center bg-slate-900/80 px-4 text-center text-sm text-slate-400">
                    Founder photo unavailable — media storage is not configured.
                  </div>
                </div>
                {/* Real Profile Photo */}
                <div className="relative shrink-0">
                  <div className="w-36 h-36 md:w-44 md:h-44 rounded-2xl overflow-hidden shadow-2xl shadow-[oklch(0.72_0.28_305)]/25 border-2 border-[oklch(0.72_0.28_305)]/30">
                    <img
                      src="/manus-storage/skyler-spillers-profile_06dba1f2.png"
                      alt="Skyler Blue Spillers"
                      className="w-full h-full object-cover object-top"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                        const fallback = event.currentTarget.nextElementSibling as HTMLElement | null;
                        if (fallback) fallback.hidden = false;
                      }}
                    />
                    <div hidden className="flex h-full items-center justify-center bg-slate-900/80 px-3 text-center text-xs text-slate-400">
                      Photo unavailable
                    </div>
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 border-2 border-background flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                </div>
                {/* Identity */}
                <div className="text-center md:text-left">
                  <h2 className="text-3xl md:text-4xl font-bold mb-0.5">Skyler Blue Spillers</h2>
                  <p className="text-[oklch(0.72_0.28_305)] font-mono text-sm mb-1">Founder &amp; Architect — SKYCOIN4444</p>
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
                      <span key={tag} className="px-2 py-0.5 rounded-full text-xs border border-[oklch(0.72_0.28_305)]/30 bg-[oklch(0.72_0.28_305)]/10 text-[oklch(0.72_0.28_305)] font-mono">{tag}</span>
                    ))}
                  </div>
                </div>
                {/* Social Links */}
                <div className="flex gap-3">
                  <a href="https://github.com/skylerblue333" target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border/50 hover:border-[oklch(0.72_0.28_305)]/50 bg-secondary/30 hover:bg-[oklch(0.72_0.28_305)]/10 transition-all text-sm">
                    <Github className="w-4 h-4" /> GitHub
                  </a>
                  <Link href="/investor">
                    <button className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[oklch(0.72_0.28_340)]/50 hover:bg-[oklch(0.72_0.28_340)]/10 transition-all text-sm text-[oklch(0.72_0.28_340)]">
                      <TrendingUp className="w-4 h-4" /> Project briefing
                    </button>
                  </Link>
                </div>
              </div>
              {/* Right: Story */}
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[oklch(0.72_0.28_305)]/30 bg-[oklch(0.72_0.28_305)]/5">
                  <Flame className="h-3 w-3 text-[oklch(0.72_0.28_305)]" />
                  <span className="text-xs font-mono text-[oklch(0.72_0.28_305)]">THE BUILDER BEHIND THE PLATFORM</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-bold leading-tight">
                  Built by one person.<br />
                  <span className="text-[oklch(0.72_0.28_305)]">Designed for millions.</span>
                </h3>
                {/* Signature quote */}
                <blockquote className="border-l-4 border-[oklch(0.72_0.28_305)] pl-4 py-1">
                  <p className="text-[oklch(0.72_0.28_305)] font-semibold italic leading-snug">
                    "I'm not a slave to robots — I have robots as slaves. I build the next generation."
                  </p>
                  <footer className="text-xs text-muted-foreground mt-1">— Skyler Blue Spillers</footer>
                </blockquote>

                <p className="text-muted-foreground leading-relaxed">
                  I'm <strong>Skyler Blue Spillers</strong> — software engineer, IT consultant, AI architect, and ecosystem builder. CEO of{" "}
                  <span className="text-[oklch(0.72_0.28_305)] font-semibold">Innovative Information Technology Resolutions LLC (IITR LLC)</span>.
                  What started as a vision is becoming an independent digital community. The codebase is substantial, but features are being reviewed and released in stages.
                </p>

                {/* Product principles and staged delivery */}
                <div className="rounded-2xl border border-[oklch(0.72_0.28_305)]/30 bg-[oklch(0.72_0.28_305)]/5 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[oklch(0.72_0.28_305)]" />
                    <span className="text-xs font-mono text-[oklch(0.72_0.28_305)] uppercase tracking-wider">Built around trust, usefulness, and proof</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div><strong>Useful by default</strong><p className="text-xs text-muted-foreground">Learning, language practice, games, creator tools, and community spaces should work without a crypto wallet.</p></div>
                    <div><strong>Human control</strong><p className="text-xs text-muted-foreground">HOPE AI explains and drafts. Sensitive actions require clear previews and explicit confirmation.</p></div>
                    <div><strong>Privacy first</strong><p className="text-xs text-muted-foreground">Use data minimization, secure identity, transparent retention, and export/delete controls.</p></div>
                    <div><strong>Evidence over hype</strong><p className="text-xs text-muted-foreground">Publish measured uptime, test results, user activity, and costs only when independently verifiable.</p></div>
                  </div>
                </div>

                <p className="text-muted-foreground leading-relaxed">
                  Through <span className="text-[oklch(0.72_0.28_305)] font-semibold">IITR LLC</span>, I deliver enterprise-grade IT consulting,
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
                      <item.icon className="w-5 h-5 text-[oklch(0.72_0.28_305)] shrink-0" />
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[oklch(0.72_0.28_305)]/30 bg-[oklch(0.72_0.28_305)]/5 mb-4">
              <Rocket className="h-3 w-3 text-[oklch(0.72_0.28_305)]" />
              <span className="text-xs font-mono text-[oklch(0.72_0.28_305)]">PLATFORM WALKTHROUGH</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-rainbow-slow section-header-neon">
              How <span className="text-[oklch(0.72_0.28_305)]">SKYCOIN4444</span> Works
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
                color: "oklch(0.72_0.28_305)",
              },
              {
                step: "02",
                icon: MessageSquare,
                title: "Execute",
                subtitle: "Chat OS Layer",
                desc: "Ask HOPE to explain, brainstorm, practice, or draft. The assistant must show a preview and ask before any consequential action.",
                href: "/chat",
                color: "oklch(0.72_0.28_340)",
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
                <div className="stat-card group hover:border-[oklch(0.72_0.28_305)]/50 transition-all duration-300 cursor-pointer h-full flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-4xl font-mono font-bold opacity-10 group-hover:opacity-20 transition-opacity" style={{color: `var(--accent, ${step.color})`}}>{step.step}</span>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background: `${step.color}20`}}>
                      <step.icon className="w-5 h-5" style={{color: step.color}} />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-0.5 group-hover:text-[oklch(0.72_0.28_305)] transition-colors">{step.title}</h3>
                  <p className="text-xs font-mono text-muted-foreground mb-3">{step.subtitle}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed flex-1">{step.desc}</p>
                  <div className="flex items-center gap-1 mt-4 text-xs text-muted-foreground group-hover:text-[oklch(0.72_0.28_305)] transition-colors">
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
              { icon: BarChart3, title: "Creator Tools", desc: "A developing toolkit for publishing, community building, and understanding audience engagement. Paid features are not enabled by default.", href: "/creator-economy" },
            ].map(feat => (
              <Link key={feat.title} href={feat.href}>
                <div className="stat-card group hover:border-[oklch(0.72_0.28_305)]/50 transition-all duration-300 cursor-pointer">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[oklch(0.72_0.28_305)]/10 flex items-center justify-center shrink-0 group-hover:bg-[oklch(0.72_0.28_305)]/20 transition-colors">
                      <feat.icon className="w-4 h-4 text-[oklch(0.72_0.28_305)]" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm mb-1 group-hover:text-[oklch(0.72_0.28_305)] transition-colors">{feat.title}</h4>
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
        <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.72_0.28_305)]/[0.03] via-transparent to-[oklch(0.72_0.28_200)]/[0.03]" />
        <div className="container relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[oklch(0.72_0.28_305)]/30 bg-[oklch(0.72_0.28_305)]/5 mb-4">
              <Sparkles className="h-3 w-3 text-[oklch(0.72_0.28_305)]" />
              <span className="text-xs font-mono text-[oklch(0.72_0.28_305)]">EXPLORE THE ECOSYSTEM</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-rainbow-slow section-header-neon">
              One place for <span className="text-[oklch(0.72_0.28_305)]">curiosity and community</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              These are the product areas being developed. Availability varies; preview labels are not claims of production readiness.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {[
              { icon: Brain, title: "HOPE AI", desc: "A helpful tutor and creative partner for explanations, ideas, study plans, and drafts.", href: "/hope-ai", tag: "AI companion" },
              { icon: GraduationCap, title: "Sky School", desc: "Short lessons, quizzes, skill paths, and progress you can build at your own pace.", href: "/school", tag: "Learning" },
              { icon: Gamepad2, title: "Arcade", desc: "Quick brain teasers, casual games, friendly challenges, and skill-based leaderboards.", href: "/arcade", tag: "Play" },
              { icon: MessageCircle, title: "Social Communities", desc: "Share ideas, follow topics, meet people, and take part in welcoming groups.", href: "/community", tag: "Connect" },
              { icon: Globe, title: "Language Exchange", desc: "Practice real conversations, learn useful phrases, and connect across languages.", href: "/language-partners", tag: "Languages" },
              { icon: Radio, title: "Live & Events", desc: "A developing space for creator broadcasts, community conversations, and scheduled events.", href: "/live", tag: "Live" },
            ].map((item) => (
              <Link key={item.title} href={item.href}>
                <div className="group stat-card h-full flex flex-col cursor-pointer hover:border-[oklch(0.72_0.28_305)]/50 transition-all duration-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[oklch(0.72_0.28_305)]/10 group-hover:bg-[oklch(0.72_0.28_305)]/20 transition-colors">
                      <item.icon className="w-5 h-5 text-[oklch(0.72_0.28_305)]" />
                    </div>
                    <span className="text-[10px] font-mono px-2 py-1 rounded-full border border-border/60 text-muted-foreground">{item.tag}</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 group-hover:text-[oklch(0.72_0.28_305)] transition-colors">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed flex-1">{item.desc}</p>
                  <div className="flex items-center gap-1 mt-4 text-xs text-muted-foreground group-hover:text-[oklch(0.72_0.28_305)] transition-colors">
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
                <Mic className="w-7 h-7 text-[oklch(0.72_0.28_305)]" />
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
                    <span className="text-[oklch(0.72_0.28_305)] font-mono shrink-0">&gt;</span>
                    <span className="text-muted-foreground italic truncate">{cmd}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs text-muted-foreground mt-2">Command coverage is being tested and expanded.</div>
            </div>

            {/* Platform Status */}
            <div className="stat-card p-8">
              <div className="flex items-center gap-3 mb-6">
                <Activity className="w-7 h-7 text-[oklch(0.72_0.28_305)]" />
                <Link href="/status"><h3 className="text-xl font-bold hover:text-primary transition-colors cursor-pointer">Release Readiness →</h3></Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { label: "Product status", status: "EARLY ACCESS" },
                  { label: "Authentication", status: "CONFIGURATION REQUIRED" },
                  { label: "PGP identity", status: "DEVELOPMENT" },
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
          LIVE RESOURCES — GitHub, Demo, ZIP
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-20 border-t border-border/50">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-rainbow-slow section-header-neon">
              Live <span className="text-[oklch(0.72_0.28_305)]">Resources</span>
            </h2>
            <p className="text-muted-foreground">
Project links included with this build. Check access, ownership, and current deployment status before sharing.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto mb-8">
            <a href="https://skycoin4444-izajymrg.manus.space" target="_blank" rel="noopener noreferrer" className="stat-card group hover:border-[oklch(0.72_0.28_305)]/50 transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[oklch(0.72_0.28_305)]/10 flex items-center justify-center shrink-0 group-hover:bg-[oklch(0.72_0.28_305)]/20 transition-colors">
                <Globe className="w-6 h-6 text-[oklch(0.72_0.28_305)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold flex items-center gap-2">Live Demo <ExternalLink className="w-3 h-3 text-muted-foreground" /></div>
                <div className="text-sm text-muted-foreground">skycoin4444-izajymrg.manus.space</div>
              </div>
            </a>

            <a href="https://github.com/skylerblue333/Final-intergation-shadowchat-" target="_blank" rel="noopener noreferrer" className="stat-card group hover:border-[oklch(0.72_0.28_305)]/50 transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[oklch(0.72_0.28_340)]/10 flex items-center justify-center shrink-0 group-hover:bg-[oklch(0.72_0.28_340)]/20 transition-colors">
                <Github className="w-6 h-6 text-[oklch(0.72_0.28_340)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold flex items-center gap-2">Source Repository <ExternalLink className="w-3 h-3 text-muted-foreground" /></div>
                <div className="text-sm text-muted-foreground">Final-intergation-shadowchat-</div>
              </div>
            </a>

            <a href="https://github.com/skylerblue333/Skycoin-done-444-fix" target="_blank" rel="noopener noreferrer" className="stat-card group hover:border-[oklch(0.72_0.28_305)]/50 transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[oklch(0.7_0.2_200)]/10 flex items-center justify-center shrink-0 group-hover:bg-[oklch(0.7_0.2_200)]/20 transition-colors">
                <Github className="w-6 h-6 text-[oklch(0.7_0.2_200)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold flex items-center gap-2">Skycoin-done-444-fix <ExternalLink className="w-3 h-3 text-muted-foreground" /></div>
                <div className="text-sm text-muted-foreground">Repository link · deployment not verified</div>
              </div>
            </a>

            <a href="https://drive.google.com/file/d/1HKXHGjYNu2FUa41b4aiPelf75ThRZ_Za/view?usp=drivesdk" target="_blank" rel="noopener noreferrer" className="stat-card group hover:border-[oklch(0.72_0.28_305)]/50 transition-all flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[oklch(0.8_0.15_90)]/10 flex items-center justify-center shrink-0 group-hover:bg-[oklch(0.8_0.15_90)]/20 transition-colors">
                <Download className="w-6 h-6 text-[oklch(0.8_0.15_90)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold flex items-center gap-2">Project Archive <ExternalLink className="w-3 h-3 text-muted-foreground" /></div>
                <div className="text-sm text-muted-foreground">SKYCOIN4444-Final-Integration.zip</div>
              </div>
            </a>
          </div>

          <div className="text-center">
            <p className="text-xs text-muted-foreground font-mono">
              Development checkpoint &middot; Feature availability and launch status are disclosed honestly
            </p>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          FINAL CTA
          ═══════════════════════════════════════════════════════════════ */}
      <section className="py-24 border-t border-border/50 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.72_0.28_305)]/[0.03] to-transparent" />
        <div className="container text-center relative z-10">
          <Rocket className="w-10 h-10 text-[oklch(0.72_0.28_305)] mx-auto mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold mb-4 text-rainbow-slow section-header-neon">
            A Better Digital <span className="text-[oklch(0.72_0.28_305)]">Community Starts Here</span>.
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-4">
            Explore the early build, share feedback, and help shape what becomes useful next.
          </p>
          <p className="text-sm font-mono text-[oklch(0.72_0.28_305)] mb-10">
            🚀 One Platform. One Ecosystem. Unlimited Potential.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/ecosystem">
              <Button size="lg" className="bg-[oklch(0.72_0.28_305)] hover:bg-[oklch(0.65_0.28_305)] text-black font-semibold gap-2 h-12 px-8">
                <Sparkles className="w-5 h-5" />
                Enter the Platform
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>

            <Link href="/token">
              <Button size="lg" variant="ghost" className="text-muted-foreground hover:text-foreground gap-2 h-12 px-8">
                <TrendingUp className="w-5 h-5" />
                SKY444 Token
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * Navigation — SKYCOIN4444
 * Compact production header with one primary destination and a single sign-in action.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  Zap, Search, Command, ChevronDown, Menu, X, Rocket, ArrowRight,
  Globe, Coins, Trophy, Brain, Home, Hash, Video, Camera,
  MessageSquare, Users, Star, Radio, Wallet, TrendingUp, Layers,
  Sparkles, BarChart3, Target, Building2, Cpu, ShoppingBag,
  Gamepad2, Gift, Crown, Heart, Code2, BookOpen, Activity,
  Flame, GraduationCap, Bot, ChevronRight, PieChart, UserCircle2,
  Pickaxe, ArrowLeftRight, LogIn, Sun, Moon, Compass
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { VoiceMuteButton } from "@/components/AlwaysOnVoice";
import { HeaderAccessibilityButton } from "@/components/VoiceControlBar";
import { QUICK_GROUPS } from "@/shells/os/QuickLaunchBar";

// ─── Mega-menu data ───────────────────────────────────────────────────────────
const NAV_GROUPS = [
  {
    label: "Social",
    icon: Globe,
    color: "text-cyan-400",
    items: [
      { label: "Feed",        href: "/social",         icon: Home,         desc: "Personalized social feed"       },
      { label: "Boards",      href: "/boards",         icon: Hash,         desc: "Lawful topic imageboards"       },
      { label: "Explore",     href: "/explore",        icon: Hash,         desc: "Discover trending content"      },
      { label: "Reels",       href: "/reels",          icon: Video,        desc: "Short-form video"               },
      { label: "Stories",     href: "/stories",        icon: Camera,       desc: "24-hour story updates"          },
      { label: "Messages & Calls", href: "/messages",  icon: MessageSquare,desc: "Private messages and calls"     },
      { label: "Dating & Spoil", href: "/dating",      icon: Heart,        desc: "18+ Super-Gift, Tip 500, Charity Date Raffle" },
      { label: "Communities", href: "/community",      icon: Users,        desc: "Topic communities"              },
      { label: "Creators",    href: "/creator-studio", icon: Star,         desc: "Creator tools & studio"         },
      { label: "Streaming",   href: "/streaming",      icon: Radio,        desc: "Live streams & VOD"             },
      { label: "Video Hub",   href: "/video",          icon: Video,        desc: "Upload, watch, and live rooms"  },
      { label: "Language",    href: "/language-exchange", icon: BookOpen,  desc: "Language exchange rooms"        },
    ],
  },
  {
    label: "Crypto",
    icon: Coins,
    color: "text-yellow-400",
    items: [
      { label: "Wallet",      href: "/wallet",         icon: Wallet,       desc: "Preview only; custody is disabled" },
      { label: "Staking",     href: "/staking",        icon: Zap,          desc: "Staking is disabled"            },
      { label: "Token Swap",  href: "/token-swap",     icon: TrendingUp,   desc: "Swaps are disabled"             },
      { label: "DeFi",        href: "/defi",           icon: Layers,       desc: "Financial preview only"         },
      { label: "NFT Gallery", href: "/nft-gallery",    icon: Sparkles,     desc: "Collection preview"             },
      { label: "Trading",     href: "/trading",        icon: BarChart3,    desc: "Trading is disabled"            },
      { label: "Yield Farm",  href: "/farming",        icon: Target,       desc: "Yield products are disabled"    },
      { label: "Governance",  href: "/governance",     icon: Building2,    desc: "Governance preview"             },
    ],
  },
  {
    label: "Earn",
    icon: Trophy,
    color: "text-[#f59e0b]",
    items: [
      { label: "Mining preview", href: "/mining",      icon: Cpu,          desc: "Mining rewards are disabled"    },
      { label: "Super Shop", href: "/marketplace",    icon: ShoppingBag,  desc: "Cyber-noir catalog"           },
      { label: "Token store", href: "/token-store",    icon: Coins,         desc: "SKY444T utility credits at $0.44" },
      { label: "Economy",     href: "/economy",        icon: BarChart3,    desc: "Unit economics and take-rates" },
      { label: "Tournaments", href: "/tournaments",    icon: Trophy,       desc: "Prize payouts are disabled"     },
      { label: "Gaming",      href: "/gaming",         icon: Gamepad2,     desc: "Play-to-impact games"           },
      { label: "Referrals",   href: "/referrals",      icon: Gift,         desc: "Referral rewards are disabled"  },
      { label: "Leaderboards",href: "/leaderboards",   icon: Crown,        desc: "Weekly seasonal leagues"          },
      { label: "Squads",      href: "/squads",         icon: Crown,        desc: "Weekly charity turf wars"         },
      { label: "Chests",      href: "/chests",         icon: Gift,         desc: "Co-op mystery chest links"        },
      { label: "Bounties",    href: "/bounties",       icon: Target,       desc: "SKY444T micro-bounty escrow"      },
      { label: "Impact Map",  href: "/impact-map",     icon: Heart,        desc: "PGP-signed charity receipts"      },
      { label: "Charity",     href: "/charity",        icon: Heart,        desc: "Donations are disabled"         },
      { label: "Affiliate",   href: "/affiliate",      icon: Target,       desc: "Affiliate payouts are disabled" },
    ],
  },
  {
    label: "HOPE AI",
    icon: Brain,
    color: "text-[#00ff9d]",
    items: [
      { label: "HOPE AI Chat",   href: "/hope-ai",         icon: Sparkles,     desc: "Talk to your HOPE AI assistant"  },
      { label: "Mission Control",href: "/mission-control", icon: Target,       desc: "Command center & digital twin"   },
      { label: "HOPE AI Control",href: "/hope-ai-control", icon: Activity,     desc: "Orchestrator control panel"      },
      { label: "AI Brain",       href: "/ai-brain",        icon: Brain,        desc: "AI command center"              },
      { label: "AI Core",        href: "/ai-core",         icon: Cpu,          desc: "Core AI engine"                 },
      { label: "AI Intelligence",href: "/ai-intelligence", icon: Activity,     desc: "Moderation & sentiment hub"      },
      { label: "AI Engineer",    href: "/ai-engineer",     icon: Cpu,          desc: "AI-powered dev tools"           },
      { label: "Code Studio",    href: "/ai-code-studio",  icon: Code2,        desc: "AI coding assistant"            },
      { label: "Copy Studio",    href: "/ai-copy-studio",  icon: Sparkles,     desc: "AI content generation"          },
      { label: "AI Personas",    href: "/ai-personas",     icon: Bot,          desc: "AI persona system"              },
      { label: "AI Tools",       href: "/ai-tools",        icon: Sparkles,     desc: "12 AI tools + grey-area suite"  },
      { label: "Agent Engine",   href: "/ai-agent",        icon: Bot,          desc: "24/7 auto-post & code gen"      },
    ],
  },
];

const ALL_ROUTES = NAV_GROUPS.flatMap(g => g.items).concat([
  { label: "Dashboard",    href: "/dashboard",    icon: BarChart3,    desc: "Your main dashboard"       },
  { label: "Ecosystem",    href: "/ecosystem",    icon: Globe,        desc: "Ecosystem overview"        },
  { label: "Project briefing",href: "/investor",     icon: Building2,    desc: "No token sale is open"      },
  { label: "Token Metrics",href: "/token-metrics",icon: PieChart,     desc: "Preview metrics only"            },
  { label: "Unhidden Mode",href: "/unhidden",     icon: Zap,          desc: "Power user control panel"  },
  { label: "Crypto Hub",   href: "/crypto-hub",   icon: Coins,        desc: "Financial features disabled"   },
]);

const PRIMARY_CTA = {
  label: "Explore",
  href: "/explore",
  icon: Compass,
};

// ─── Command Palette ──────────────────────────────────────────────────────────
function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setTimeout(() => inputRef.current?.focus(), 50); setQuery(""); }
  }, [open]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const filtered = query.trim()
    ? ALL_ROUTES.filter(r =>
        r.label.toLowerCase().includes(query.toLowerCase()) ||
        r.desc?.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : ALL_ROUTES.slice(0, 8);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-xl mx-4 bg-slate-900/98 border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-500/10 overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ animation: "scaleIn 150ms cubic-bezier(0.23,1,0.32,1)" }}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-700/50">
          <Search className="w-4 h-4 text-cyan-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pages, features, actions…"
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <kbd className="text-[10px] text-slate-500 border border-slate-700 rounded px-1.5 py-0.5">ESC</kbd>
        </div>
        <div className="py-2 max-h-80 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-6">No results found</p>
          ) : filtered.map(route => (
            <button
              key={route.href}
              onClick={() => { navigate(route.href); onClose(); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-cyan-500/10 transition-colors text-left group"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 group-hover:bg-cyan-500/20 transition-colors">
                <route.icon className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">{route.label}</p>
                {route.desc && <p className="text-xs text-slate-500 truncate">{route.desc}</p>}
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
            </button>
          ))}
        </div>
        <div className="px-4 py-2 border-t border-slate-700/50 flex items-center gap-4 text-[11px] text-slate-500">
          <span><kbd className="border border-slate-700 rounded px-1">↑↓</kbd> navigate</span>
          <span><kbd className="border border-slate-700 rounded px-1">↵</kbd> select</span>
          <span><kbd className="border border-slate-700 rounded px-1">ESC</kbd> close</span>
        </div>
      </div>
    </div>
  );
}

// ─── Mega Menu dropdown ───────────────────────────────────────────────────────
function MegaMenu({ group, onClose }: { group: typeof NAV_GROUPS[0]; onClose: () => void }) {
  return (
    <div
      className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[520px] bg-slate-900/98 border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden backdrop-blur-xl"
      style={{ animation: "megaMenuIn 180ms cubic-bezier(0.23,1,0.32,1)" }}
    >
      <div className="p-2">
        <div className="grid grid-cols-2 gap-0.5">
          {group.items.map(item => (
            <Link key={`${item.href}-${item.label}`} href={item.href} onClick={onClose}>
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-800/80 transition-all duration-150 group cursor-pointer">
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 group-hover:bg-slate-700 transition-colors">
                  <item.icon className={`w-4 h-4 ${group.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white leading-tight">{item.label}</p>
                  <p className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">{item.desc}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <div className="px-4 py-2.5 border-t border-slate-800/60 bg-slate-950/40 flex items-center justify-between">
        <span className="text-[11px] text-slate-500">{group.items.length} features</span>
        <Link href={group.items[0].href} onClick={onClose}>
          <span className={`text-[11px] font-medium ${group.color} flex items-center gap-1 hover:opacity-80 transition-opacity cursor-pointer`}>
            Explore all <ChevronRight className="w-3 h-3" />
          </span>
        </Link>
      </div>
    </div>
  );
}

// ─── Main Navigation ──────────────────────────────────────────────────────────
export function Navigation() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setCommandOpen(true); }
      if (e.key === "Escape") { setExploreOpen(false); setActiveMenu(null); setMobileOpen(false); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  useEffect(() => { setActiveMenu(null); setMobileOpen(false); setExploreOpen(false); }, [location]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
        setExploreOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const toggleMenu = useCallback((label: string) =>
    setActiveMenu(prev => prev === label ? null : label), []);

  return (
    <>
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />

      <nav
        ref={navRef}
        className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-300 ${
          scrolled
            ? "bg-[#07090d]/96 backdrop-blur-xl border-b border-[#00ff9d]/20 shadow-2xl shadow-black/50"
            : "bg-[#07090d]/85 backdrop-blur-md border-b border-transparent"
        }`}
      >
        {/* Top gradient line */}
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent, rgba(0, 255, 157, 0.8), rgba(245, 158, 11, 0.6), rgba(0, 255, 157, 0.7), transparent)" }}
        />

        <div className="max-w-screen-xl mx-auto px-4 lg:px-6">
          <div className="flex h-14 items-center gap-2">

            {/* ── Logo ── */}
            <Link href="/" aria-label="SKYCOIN4444 home">
              <div className="flex items-center gap-2.5 mr-4 group cursor-pointer shrink-0">
                <div className="relative w-8 h-8">
                  <div
                    className="absolute inset-0 rounded-lg opacity-90 group-hover:opacity-100 transition-opacity"
                    style={{ background: "linear-gradient(135deg, #00ff9d, #f59e0b)" }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-white" />
                  </div>
                  <div className="absolute inset-0 rounded-lg ring-1 ring-cyan-400/30 group-hover:ring-cyan-400/60 transition-all" />
                </div>
                <span className="hidden sm:block text-sm font-semibold tracking-tight text-white">
                  SKYCOIN4444
                </span>
              </div>
            </Link>

            {/* ── Desktop mega-menu groups ── */}
            <div className="hidden xl:flex items-center gap-0.5">
              {NAV_GROUPS.map(group => (
                <div key={group.label} className="relative">
                  <button
                    type="button"
                    aria-expanded={activeMenu === group.label}
                    aria-haspopup="true"
                    onClick={() => toggleMenu(group.label)}
                    className={`flex items-center gap-1.5 whitespace-nowrap px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                      activeMenu === group.label ? "text-white" : "text-gray-400 hover:text-white"
                    }`}
                    style={activeMenu === group.label ? { background: "rgba(0, 255, 157, 0.15)" } : {}}
                  >
                    <group.icon className={`w-3.5 h-3.5 ${group.color}`} />
                    {group.label}
                    <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${activeMenu === group.label ? "rotate-180" : ""}`} />
                  </button>
                  {activeMenu === group.label && (
                    <MegaMenu group={group} onClose={() => setActiveMenu(null)} />
                  )}
                </div>
              ))}
            </div>

            <div className="hidden lg:flex items-center gap-2 ml-auto">
              <div className="relative flex items-center">
                <Button
                  asChild
                  size="sm"
                  className="h-8 whitespace-nowrap rounded-l-lg rounded-r-none border-0 bg-cyan-500 px-3.5 text-xs font-semibold text-slate-950 shadow-none hover:bg-cyan-400 focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Link href={PRIMARY_CTA.href}>
                    <PRIMARY_CTA.icon className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                    {PRIMARY_CTA.label}
                  </Link>
                </Button>
                <button
                  type="button"
                  aria-label="Open explore destinations"
                  aria-expanded={exploreOpen}
                  onClick={() => setExploreOpen(open => !open)}
                  aria-controls="explore-destinations"
                  className="inline-flex h-8 items-center rounded-r-lg bg-cyan-500 px-1.5 text-slate-950 hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                >
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${exploreOpen ? "rotate-180" : ""}`} />
                </button>
                {exploreOpen && (
                  <div id="explore-destinations" role="menu" className="absolute right-0 top-full z-[120] mt-2 w-64 rounded-xl border border-white/10 bg-[#080b12] p-2 shadow-2xl">
                    {QUICK_GROUPS.map(group => (
                      <Link key={group.id} href={group.href} onClick={() => setExploreOpen(false)}>
                        <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/5">
                          <group.icon className="h-3.5 w-3.5 text-cyan-400" />
                          {group.label}
                        </div>
                      </Link>
                    ))}
                    <Link href="/platform-map" onClick={() => setExploreOpen(false)}>
                      <div className="mt-1 flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white">
                        All features
                        <ChevronRight className="h-3 w-3" />
                      </div>
                    </Link>
                  </div>
                )}
              </div>

              <div className="mx-1 h-6 w-px bg-slate-700/60" />

              <VoiceMuteButton />
              <HeaderAccessibilityButton />
              <ThemeSwitcher compact />

              {/* Search */}
              <button
                type="button"
                aria-label="Open search"
                onClick={() => setCommandOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-white transition-all duration-150 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                style={{ background: "rgba(16, 20, 28, 0.7)", border: "1px solid rgba(0, 255, 157, 0.20)" }}
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden xl:block text-xs">Search</span>
                <kbd className="hidden xl:flex items-center gap-0.5 text-[10px] text-slate-600 border border-slate-700 rounded px-1">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </button>

              {/* Account / Sign In */}
              {user ? (
                <div className="relative">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 max-w-[160px] rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white shadow-none hover:bg-white/10"
                    onClick={() => setActiveMenu(activeMenu === "account" ? null : "account")}
                    data-testid="account-pill"
                  >
                    <UserCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    <span className="truncate">{user.username || user.name || "Account"}</span>
                  </Button>
                  {activeMenu === "account" && (
                    <div className="absolute right-0 mt-2 w-44 rounded-xl border border-white/10 bg-[#07090d] p-2 shadow-xl">
                      <Link href="/dashboard" className="block rounded-lg px-3 py-2 text-xs text-zinc-200 hover:bg-white/5" onClick={() => setActiveMenu(null)}>Dashboard</Link>
                      <Link href="/profile" className="block rounded-lg px-3 py-2 text-xs text-zinc-200 hover:bg-white/5" onClick={() => setActiveMenu(null)}>Profile</Link>
                      <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-xs text-amber-200 hover:bg-white/5" onClick={() => { setActiveMenu(null); void logout(); }}>
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Button
                  asChild
                  size="sm"
                  className="h-8 rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-white shadow-none hover:bg-white/10"
                >
                  <Link href={getLoginUrl()}>
                    <LogIn className="w-3.5 h-3.5 mr-1.5" />Sign In
                  </Link>
                </Button>
              )}
            </div>

            <div className="ml-auto flex items-center gap-1.5 lg:hidden">
              <VoiceMuteButton />
              <HeaderAccessibilityButton />
              {user ? (
                <Button asChild size="sm" className="h-8 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400">
                  <Link href="/explore">Explore</Link>
                </Button>
              ) : (
                <Button asChild size="sm" className="h-8 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400">
                  <Link href={getLoginUrl()}>Sign In</Link>
                </Button>
              )}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
                className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-700/60 active:bg-slate-700 active:scale-95 transition-all duration-150"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile menu ── */}
        {mobileOpen && (
          <div className="absolute left-0 right-0 top-full z-[110] max-h-[calc(100dvh-7.5rem)] overflow-y-auto border-t border-slate-800/60 bg-[#080b12] lg:hidden">
            {/* Search row */}
            <div className="px-4 pt-3 pb-2">
              <button
                onClick={() => { setCommandOpen(true); setMobileOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl bg-slate-800/60 border border-slate-700/50 text-slate-300 text-sm hover:border-[#00ff9d]/50 hover:text-white active:scale-[0.99] transition-all duration-150"
              >
                <Search className="w-4 h-4 text-[#00ff9d] shrink-0" />
                <span className="flex-1 text-left">Search anything…</span>
                <kbd className="hidden text-[10px] text-slate-600 border border-slate-700 rounded px-1.5 py-0.5 font-mono sm:inline">⌘K</kbd>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 px-4 pb-3">
              <Button asChild size="sm" className="h-9 w-full rounded-lg bg-cyan-500 text-xs font-semibold text-slate-950 hover:bg-cyan-400">
                <Link href="/explore" onClick={() => setMobileOpen(false)}>Explore</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-9 w-full rounded-lg border-white/15 text-xs font-semibold text-white">
                <Link href="/social" onClick={() => setMobileOpen(false)}>Social</Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-1 px-3 pb-3">
              {QUICK_GROUPS.map(group => (
                <Link key={group.id} href={group.href} onClick={() => setMobileOpen(false)} className="block">
                  <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-800/70">
                    <group.icon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{group.label}</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Nav groups */}
            {NAV_GROUPS.map(group => (
              <div key={group.label} className="px-3 py-2">
                <p className={`text-[11px] font-semibold uppercase tracking-wider px-2 mb-2 ${group.color}`}>
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {group.items.map(item => (
                    <Link key={`${item.href}-${item.label}`} href={item.href} onClick={() => setMobileOpen(false)} className="block">
                      <div className="flex items-center gap-2.5 px-3 py-3 rounded-xl hover:bg-slate-800/70 active:bg-slate-700/80 active:scale-[0.98] transition-all duration-150 cursor-pointer border border-transparent hover:border-slate-700/50">
                        <item.icon className={`w-4 h-4 ${group.color} shrink-0`} />
                        <span className="text-sm text-slate-200 truncate font-medium">{item.label}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}

            {/* Mobile account CTA */}
            <div className="px-4 py-3 border-t border-slate-800/60">
              {user ? (
                <div className="space-y-2">
                  <Button asChild className="w-full bg-gradient-to-r from-white to-slate-200 text-slate-900 font-extrabold">
                    <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                      <UserCircle2 className="w-4 h-4 mr-2" />{user.username || user.name || "Account"}
                    </Link>
                  </Button>
                  <Button type="button" variant="outline" className="w-full" onClick={() => { setMobileOpen(false); void logout(); }}>
                    Sign out
                  </Button>
                </div>
              ) : (
                <Button asChild className="w-full bg-gradient-to-r from-white to-slate-200 text-slate-900 font-extrabold">
                  <Link href={getLoginUrl()} onClick={() => setMobileOpen(false)}>
                    <LogIn className="w-4 h-4 mr-2" />Sign In to Get Started
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </nav>

      <div className="h-14" />

      <style>{`
        @keyframes megaMenuIn {
          from { opacity:0; transform:translateX(-50%) translateY(-6px) scale(0.97); }
          to   { opacity:1; transform:translateX(-50%) translateY(0) scale(1); }
        }
        @keyframes scaleIn {
          from { opacity:0; transform:scale(0.96); }
          to   { opacity:1; transform:scale(1); }
        }
      `}</style>
    </>
  );
}

export default Navigation;

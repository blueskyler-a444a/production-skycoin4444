/**
 * Navigation — SKYCOIN4444
 * Compact production header with primary destinations and an Explore All Areas drawer.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  Zap, Search, Command, ChevronDown, Menu, X, ArrowRight,
  Compass, LogIn, UserCircle2, Shield,
} from "lucide-react";
import { getLoginUrl } from "@/const";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { VoiceMuteButton } from "@/components/AlwaysOnVoice";
import { CelebrationMuteToggle } from "@/components/CelebrationMuteToggle";
import { HeaderAccessibilityButton } from "@/components/VoiceControlBar";
import { QUICK_GROUPS } from "@/shells/os/QuickLaunchBar";
import { NotificationBell } from "@/components/NotificationBell";
import { ExploreAreasDrawer } from "@/components/ExploreAreasDrawer";
import {
  CLOSE_EXPLORE_EVENT,
  OPEN_EXPLORE_EVENT,
  primaryNavItems,
} from "@/lib/navRegistry";
import { navIcon } from "@/lib/navIcons";

const PRIMARY_CTA = {
  label: "Explore",
  href: "/explore",
  icon: Compass,
};

const PRIMARY_LINKS = primaryNavItems();

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const routes = [
    ...PRIMARY_LINKS.map((item) => ({
      label: item.label,
      href: item.path,
      desc: item.description,
      icon: navIcon(item.iconName),
    })),
    ...QUICK_GROUPS.map((group) => ({
      label: group.label,
      href: group.href,
      desc: "Quick launch destination",
      icon: group.icon,
    })),
  ];

  useEffect(() => {
    if (open) { setTimeout(() => inputRef.current?.focus(), 50); setQuery(""); }
  }, [open]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const filtered = query.trim()
    ? routes.filter((route) =>
        route.label.toLowerCase().includes(query.toLowerCase()) ||
        route.desc?.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : routes.slice(0, 8);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative mx-4 w-full max-w-xl overflow-hidden rounded-2xl border border-cyan-500/30 bg-slate-900/98 shadow-2xl shadow-cyan-500/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-700/50 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-cyan-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              window.dispatchEvent(new CustomEvent("sky:easter-search", { detail: e.target.value }));
            }}
            placeholder="Search pages, features, actions…"
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          <kbd className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-500">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No results found</p>
          ) : filtered.map((route) => (
            <button
              key={`${route.href}-${route.label}`}
              onClick={() => { navigate(route.href); onClose(); }}
              className="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-cyan-500/10"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 group-hover:bg-cyan-500/20">
                <route.icon className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">{route.label}</p>
                {route.desc && <p className="truncate text-xs text-slate-500">{route.desc}</p>}
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-cyan-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Navigation() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  const closeExplore = useCallback(() => setExploreOpen(false), []);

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

  useEffect(() => {
    const open = () => setExploreOpen(true);
    const close = () => setExploreOpen(false);
    window.addEventListener(OPEN_EXPLORE_EVENT, open);
    window.addEventListener(CLOSE_EXPLORE_EVENT, close);
    return () => {
      window.removeEventListener(OPEN_EXPLORE_EVENT, open);
      window.removeEventListener(CLOSE_EXPLORE_EVENT, close);
    };
  }, []);

  useEffect(() => { setActiveMenu(null); setMobileOpen(false); setExploreOpen(false); }, [location]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <>
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      <ExploreAreasDrawer open={exploreOpen} onClose={closeExplore} variant="desktop" />
      <ExploreAreasDrawer open={exploreOpen} onClose={closeExplore} variant="mobile" />

      <nav
        ref={navRef}
        className={`fixed left-0 right-0 top-0 z-[100] transition-all duration-300 ${
          scrolled
            ? "border-b border-[#00ff9d]/20 bg-[#07090d]/96 shadow-2xl shadow-black/50 backdrop-blur-xl"
            : "border-b border-transparent bg-[#07090d]/85 backdrop-blur-md"
        }`}
        data-testid="desktop-primary-nav"
      >
        <div
          className="absolute left-0 right-0 top-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent, rgba(0, 255, 157, 0.8), rgba(245, 158, 11, 0.6), rgba(0, 255, 157, 0.7), transparent)" }}
        />

        <div className="mx-auto max-w-screen-xl px-4 lg:px-6">
          <div className="flex h-14 items-center gap-2">
            <Link href="/" aria-label="SKYCOIN4444 home">
              <div
                className="group mr-3 flex shrink-0 cursor-pointer items-center gap-2.5"
                data-testid="skycoin-header-logo"
                onClick={() => window.dispatchEvent(new Event("sky:easter-logo"))}
              >
                <div className="relative h-8 w-8">
                  <div
                    className="absolute inset-0 rounded-lg opacity-90 transition-opacity group-hover:opacity-100"
                    style={{ background: "linear-gradient(135deg, #00ff9d, #f59e0b)" }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Zap className="h-4 w-4 text-white" />
                  </div>
                </div>
                <span className="hidden text-sm font-semibold tracking-tight text-white sm:block">
                  SKYCOIN4444
                </span>
              </div>
            </Link>

            <div className="hidden items-center gap-0.5 lg:flex">
              {PRIMARY_LINKS.map((item) => {
                const Icon = navIcon(item.iconName);
                const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
                return (
                  <Link key={item.id} href={item.path}>
                    <span
                      className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium ${
                        active ? "bg-[#00ff9d]/15 text-white" : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#00ff9d]" />
                      {item.shortLabel}
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="ml-auto hidden items-center gap-2 lg:flex">
              <div className="relative flex items-center">
                <Button
                  type="button"
                  size="sm"
                  aria-label="Open explore destinations"
                  aria-expanded={exploreOpen}
                  aria-controls="explore-all-areas"
                  data-testid="nav-explore-button"
                  onClick={() => setExploreOpen((open) => !open)}
                  className="h-8 whitespace-nowrap rounded-lg border-0 bg-cyan-500 px-3.5 text-xs font-semibold text-slate-950 shadow-none hover:bg-cyan-400"
                >
                  <PRIMARY_CTA.icon className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                  {PRIMARY_CTA.label}
                  <ChevronDown className={`ml-1 h-3.5 w-3.5 transition-transform ${exploreOpen ? "rotate-180" : ""}`} />
                </Button>
              </div>

              <div className="mx-1 h-6 w-px bg-slate-700/60" />

              <CelebrationMuteToggle />
              <VoiceMuteButton />
              <HeaderAccessibilityButton />
              <ThemeSwitcher compact />
              <NotificationBell />

              <button
                type="button"
                aria-label="Open search"
                onClick={() => setCommandOpen(true)}
                className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-gray-400 transition-all duration-150 hover:text-white"
                style={{ background: "rgba(16, 20, 28, 0.7)", border: "1px solid rgba(0, 255, 157, 0.20)" }}
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden text-xs xl:block">Search</span>
                <kbd className="hidden items-center gap-0.5 rounded border border-slate-700 px-1 text-[10px] text-slate-600 xl:flex">
                  <Command className="h-2.5 w-2.5" />K
                </kbd>
              </button>

              {user ? (
                <div className="relative flex items-center gap-2">
                  {user.role === "admin" && (
                    <Link href="/admin">
                      <span
                        data-testid="nav-admin-badge"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/15 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-[#f59e0b]"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        Admin
                      </span>
                    </Link>
                  )}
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
                      {user.role === "admin" && (
                        <Link href="/admin" className="block rounded-lg px-3 py-2 text-xs text-[#f59e0b] hover:bg-white/5" onClick={() => setActiveMenu(null)}>Admin</Link>
                      )}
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
                    <LogIn className="mr-1.5 h-3.5 w-3.5" />Sign In
                  </Link>
                </Button>
              )}
            </div>

            <div className="ml-auto flex items-center gap-1.5 lg:hidden">
              <NotificationBell />
              <CelebrationMuteToggle />
              <VoiceMuteButton />
              <HeaderAccessibilityButton />
              <Button
                type="button"
                size="sm"
                className="h-8 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                onClick={() => setExploreOpen(true)}
              >
                Explore
              </Button>
              {user?.role === "admin" && (
                <Link href="/admin">
                  <span data-testid="nav-admin-badge-mobile" className="inline-flex h-8 items-center rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/15 px-2 text-[10px] font-semibold uppercase text-[#f59e0b]">
                    Admin
                  </span>
                </Link>
              )}
              {!user && (
                <Button asChild size="sm" className="h-8 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white">
                  <Link href={getLoginUrl()}>Sign In</Link>
                </Button>
              )}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
                className="rounded-xl p-2.5 text-slate-300 transition-all duration-150 hover:bg-slate-700/60 hover:text-white"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div className="absolute left-0 right-0 top-full z-[110] max-h-[calc(100dvh-7.5rem)] overflow-y-auto border-t border-slate-800/60 bg-[#080b12] lg:hidden">
            <div className="px-4 pb-2 pt-3">
              <button
                onClick={() => { setCommandOpen(true); setMobileOpen(false); }}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-800/60 px-4 py-3.5 text-sm text-slate-300"
              >
                <Search className="h-4 w-4 shrink-0 text-[#00ff9d]" />
                <span className="flex-1 text-left">Search anything…</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 px-4 pb-3">
              <Button type="button" size="sm" className="h-9 w-full rounded-lg bg-cyan-500 text-xs font-semibold text-slate-950" onClick={() => { setMobileOpen(false); setExploreOpen(true); }}>
                Explore
              </Button>
              <Button asChild size="sm" variant="outline" className="h-9 w-full rounded-lg border-white/15 text-xs font-semibold text-white">
                <Link href="/social" onClick={() => setMobileOpen(false)}>Social</Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-1 px-3 pb-3">
              {QUICK_GROUPS.map((group) => (
                <Link key={group.id} href={group.href} onClick={() => setMobileOpen(false)} className="block">
                  <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-800/70">
                    <group.icon className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                    <span className="truncate">{group.label}</span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="border-t border-slate-800/60 px-4 py-3">
              {user ? (
                <div className="space-y-2">
                  <Button asChild className="w-full bg-gradient-to-r from-white to-slate-200 font-extrabold text-slate-900">
                    <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                      <UserCircle2 className="mr-2 h-4 w-4" />{user.username || user.name || "Account"}
                    </Link>
                  </Button>
                  {user.role === "admin" && (
                    <Button asChild variant="outline" className="w-full border-[#f59e0b]/40 text-[#f59e0b]">
                      <Link href="/admin" onClick={() => setMobileOpen(false)}>Admin</Link>
                    </Button>
                  )}
                  <Button type="button" variant="outline" className="w-full" onClick={() => { setMobileOpen(false); void logout(); }}>
                    Sign out
                  </Button>
                </div>
              ) : (
                <Button asChild className="w-full bg-gradient-to-r from-white to-slate-200 font-extrabold text-slate-900">
                  <Link href={getLoginUrl()} onClick={() => setMobileOpen(false)}>
                    <LogIn className="mr-2 h-4 w-4" />Sign In to Get Started
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </nav>

      <div className="h-14" />
    </>
  );
}

export default Navigation;

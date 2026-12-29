/**
 * CommandPalette — Cmd+K / Ctrl+K global search + navigation.
 * Catalog is sourced from the nav registry plus games, courses, shop, squads, bounties, and causes.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Search } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { navIcon } from "@/lib/navIcons";
import {
  filterSearchCatalog,
  liveSearchEntries,
  staticSearchCatalog,
  type SearchEntry,
} from "@/lib/searchCatalog";
import { trpc } from "@/lib/trpc";
import { EASTER_EGG_KEYS, paletteLabelForEgg, type EasterEggKey } from "@shared/sprint80";
import { listFoundEasterEggs, subscribeFoundEasterEggs } from "@/lib/easterEggFound";
import { notifyEasterOpen } from "@/components/EasterEggHost";

const KIND_LABEL: Record<SearchEntry["kind"], string> = {
  route: "Route",
  game: "Game",
  course: "Course",
  shop: "Shop",
  squad: "Squad",
  bounty: "Bounty",
  cause: "Cause",
};

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [foundEggs, setFoundEggs] = useState<EasterEggKey[]>(() => listFoundEasterEggs());
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const squads = trpc.squads.list.useQuery(undefined, { enabled: open, retry: false });
  const bounties = trpc.bounties.list.useQuery(undefined, { enabled: open, retry: false });

  useEffect(() => subscribeFoundEasterEggs(() => setFoundEggs(listFoundEasterEggs())), []);

  const catalog = useMemo(() => {
    const live = liveSearchEntries({
      squads: squads.data?.entries,
      bounties: bounties.data?.bounties,
    });
    const eggs: SearchEntry[] = foundEggs.map((eggKey) => ({
      id: `easter-${eggKey}`,
      kind: "route",
      label: paletteLabelForEgg(eggKey),
      description: "A found family keepsake.",
      href: `#easter-${eggKey}`,
      keywords: [eggKey, "keepsake", "easter", paletteLabelForEgg(eggKey)],
      iconName: "Sparkles",
    }));
    if (foundEggs.length > 0) {
      eggs.push({
        id: "easter-constellation",
        kind: "route",
        label: "Family Constellation",
        description: "A secret sky of found keepsakes.",
        href: "/stars",
        keywords: ["stars", "constellation", "family"],
        iconName: "Sparkles",
      });
    }
    return [...staticSearchCatalog(), ...live, ...eggs];
  }, [squads.data?.entries, bounties.data?.bounties, foundEggs]);

  const filtered = useMemo(() => {
    const base = filterSearchCatalog(query, catalog, isAdmin);
    if (query.trim() || foundEggs.length === 0) return base;
    const eggs = catalog.filter((entry) => entry.id.startsWith("easter-"));
    return [...eggs, ...base.filter((entry) => !entry.id.startsWith("easter-"))].slice(0, 16);
  }, [query, catalog, isAdmin, foundEggs.length]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  const execute = useCallback((entry: SearchEntry) => {
    if (entry.id.startsWith("easter-") && entry.id !== "easter-constellation") {
      const eggKey = entry.id.replace("easter-", "") as EasterEggKey;
      if ((EASTER_EGG_KEYS as readonly string[]).includes(eggKey)) notifyEasterOpen(eggKey);
      onClose();
      return;
    }
    navigate(entry.href);
    onClose();
  }, [navigate, onClose]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, Math.max(filtered.length - 1, 0)));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (filtered[selected]) execute(filtered[selected]);
      }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, filtered, selected, execute, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]" data-testid="command-palette">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search SKYCOIN4444"
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#0a0a0f] shadow-2xl shadow-cyan-500/10"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-cyan-300" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              window.dispatchEvent(new CustomEvent("sky:easter-search", { detail: e.target.value }));
            }}
            placeholder="Search routes, games, courses, shop, squads…"
            aria-label="Search routes, games, courses, shop categories, squads, bounties, and charity causes"
            className="flex-1 bg-transparent text-base text-white outline-none placeholder:text-slate-500"
          />
          <kbd className="hidden rounded border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-slate-400 sm:inline">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {filtered.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              No results for "{query}"
            </div>
          )}
          {filtered.map((entry, i) => {
            const Icon = navIcon(entry.iconName);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => execute(entry)}
                onMouseEnter={() => setSelected(i)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                  i === selected ? "bg-white/10" : "hover:bg-white/5"
                }`}
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  i === selected ? "bg-cyan-400/20" : "bg-white/5"
                }`}>
                  <Icon className={`h-4 w-4 ${i === selected ? "text-cyan-300" : "text-slate-400"}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">{entry.label}</div>
                  <div className="truncate text-xs text-slate-500">{entry.description}</div>
                </div>
                <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-500 sm:inline">
                  {KIND_LABEL[entry.kind]}
                </span>
                {entry.badge && (
                  <span className="rounded-full border border-white/10 px-1.5 py-0.5 text-[10px] text-amber-200">
                    {entry.badge}
                  </span>
                )}
                {i === selected && <ArrowRight className="h-4 w-4 shrink-0 text-cyan-300" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-xs text-slate-500">
          <span>↑↓ navigate · ↵ open · nav registry + live squads/bounties</span>
          <span>{filtered.length} results</span>
        </div>
      </div>
    </div>
  );
}

export function useCommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return { open, setOpen };
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { Search, X } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  filterNavItems,
  groupedNavItems,
  type NavItem,
} from "@/lib/navRegistry";
import { navIcon } from "@/lib/navIcons";
import { MessagesUnreadBadge } from "@/components/MessagesUnreadBadge";
import { unpublishedConcretePaths, unpublishedRouteLabel } from "@shared/unpublished-routes";

type ExploreAreasDrawerProps = {
  open: boolean;
  onClose: () => void;
  variant: "desktop" | "mobile";
};

function NavBadge({ badge }: { badge?: NavItem["badge"] }) {
  if (!badge) return null;
  const tone =
    badge === "18+" || badge === "21+"
      ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
      : badge === "LIVE"
        ? "border-rose-400/40 bg-rose-400/10 text-rose-200"
        : badge === "CHARITY"
          ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
          : "border-cyan-400/40 bg-cyan-400/10 text-cyan-200";
  return (
    <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${tone}`}>{badge}</span>
  );
}

export function ExploreAreasDrawer({ open, onClose, variant }: ExploreAreasDrawerProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isMobile = variant === "mobile";

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => filterNavItems(query, isAdmin), [query, isAdmin]);
  const groups = useMemo(() => {
    if (!query.trim()) return groupedNavItems(isAdmin);
    const grouped = groupedNavItems(isAdmin);
    return grouped
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => filtered.some((candidate) => candidate.id === item.id)),
      }))
      .filter((group) => group.items.length > 0);
  }, [filtered, isAdmin, query]);
  const betaRoutes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return unpublishedConcretePaths().filter((path) => {
      if (!needle) return true;
      return path.includes(needle) || unpublishedRouteLabel(path).toLowerCase().includes(needle);
    });
  }, [query]);

  if (!open) return null;

  return (
    <div
      className={
        isMobile
          ? "fixed inset-x-0 bottom-[9.25rem] top-14 z-[45] lg:hidden"
          : "fixed inset-0 z-[120] hidden lg:block"
      }
      data-testid={isMobile ? "mobile-more-sheet" : "explore-all-areas-drawer"}
    >
      <button
        type="button"
        aria-label="Close explore areas"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Explore all areas"
        className={
          isMobile
            ? "absolute inset-x-0 bottom-0 max-h-full overflow-hidden rounded-t-3xl border border-white/10 bg-[#080b12] shadow-2xl"
            : "absolute right-4 top-[4.25rem] flex max-h-[min(78vh,44rem)] w-[min(56rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#00ff9d]/25 bg-[#080b12] shadow-2xl shadow-black/50"
        }
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Explore All Areas</p>
            <p className="text-[11px] text-slate-400">Search every ecosystem destination in one place.</p>
          </div>
          <button
            type="button"
            aria-label="Close explore drawer"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="border-b border-white/10 px-4 py-3">
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <Search className="h-4 w-4 text-[#00ff9d]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter areas, badges, or voice names…"
              aria-label="Filter all areas"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {groups.length === 0 && betaRoutes.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No areas match that filter.</p>
          ) : (
            <div className={`grid gap-4 ${isMobile ? "grid-cols-1" : "md:grid-cols-2"}`}>
              {groups.map((group) => (
                <section key={group.category} className="rounded-2xl border border-white/5 bg-white/[0.02] p-3">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00ff9d]">
                    {group.category}
                  </h2>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = navIcon(item.iconName);
                      return (
                        <Link key={item.id} href={item.path} onClick={onClose}>
                          <div className="flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5">
                              <Icon className="h-4 w-4 text-cyan-300" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-medium text-white">{item.label}</p>
                                <NavBadge badge={item.badge} />
                                {item.id === "messages" && <MessagesUnreadBadge />}
                              </div>
                              <p className="text-[11px] leading-4 text-slate-400">{item.description}</p>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
              {betaRoutes.length > 0 ? (
                <section className={`rounded-2xl border border-amber-400/20 bg-amber-400/5 p-3 ${isMobile ? "" : "md:col-span-2"}`}>
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200">
                    Beta &amp; Coming Soon
                  </h2>
                  <div className="space-y-1">
                    {betaRoutes.map((path) => (
                      <Link key={path} href={path} onClick={onClose}>
                        <div className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">{unpublishedRouteLabel(path)}</p>
                            <p className="truncate text-[11px] text-slate-400">{path}</p>
                          </div>
                          <span className="shrink-0 rounded-full border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">Coming soon</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

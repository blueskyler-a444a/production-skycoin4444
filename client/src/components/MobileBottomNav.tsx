import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { LayoutGrid } from "lucide-react";
import { useModalOpen } from "@/lib/modalLock";
import {
  CLOSE_EXPLORE_EVENT,
  OPEN_EXPLORE_EVENT,
  mobileBarNavItems,
  requestOpenExplore,
} from "@/lib/navRegistry";
import { navIcon } from "@/lib/navIcons";
import { MessagesUnreadBadge } from "@/components/MessagesUnreadBadge";

const TABS = mobileBarNavItems();

export function MobileBottomNav() {
  const [location] = useLocation();
  const modalOpen = useModalOpen();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const open = () => setMoreOpen(true);
    const close = () => setMoreOpen(false);
    window.addEventListener(OPEN_EXPLORE_EVENT, open);
    window.addEventListener(CLOSE_EXPLORE_EVENT, close);
    return () => {
      window.removeEventListener(OPEN_EXPLORE_EVENT, open);
      window.removeEventListener(CLOSE_EXPLORE_EVENT, close);
    };
  }, []);

  useEffect(() => { setMoreOpen(false); }, [location]);

  if (modalOpen) return null;
  return (
    <>
      <nav className="safe-area-pb fixed bottom-0 left-0 right-0 z-40 overflow-x-hidden md:hidden" data-testid="mobile-bottom-nav">
        <div className="absolute inset-0 border-t border-white/10 bg-[#080b12]/95 backdrop-blur-xl" />
        <div className="relative flex h-16 items-center justify-around overflow-x-auto px-0.5">
          {TABS.map((tab) => {
            const Icon = navIcon(tab.iconName);
            const isActive = location === tab.path || (tab.path !== "/" && location.startsWith(tab.path));
            return (
              <Link key={tab.id} href={tab.path}>
                <button className={`relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors duration-150 active:scale-95 ${
                  isActive ? "text-cyan-300" : "text-slate-500 hover:text-slate-300"
                }`}>
                  <Icon className="relative h-5 w-5" />
                  <span className="relative text-[10px] font-medium leading-none">{tab.shortLabel}</span>
                </button>
              </Link>
            );
          })}
          <button
            type="button"
            data-testid="mobile-more-button"
            aria-label="More / All areas"
            aria-expanded={moreOpen}
            onClick={() => {
              if (moreOpen) window.dispatchEvent(new Event(CLOSE_EXPLORE_EVENT));
              else requestOpenExplore();
            }}
            className={`relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 ${
              moreOpen ? "bg-cyan-500 text-slate-950" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <LayoutGrid className="relative h-5 w-5" />
            <MessagesUnreadBadge className="absolute right-2 top-1" />
            <span className="relative text-[10px] font-medium leading-none">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}

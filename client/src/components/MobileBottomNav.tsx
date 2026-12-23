import { Link, useLocation } from "wouter";
import { Home, Globe, Coins, PlusCircle, User, Zap } from "lucide-react";
import { useModalOpen } from "@/lib/modalLock";

const TABS = [
  { icon: Home,       label: "Home",    href: "/" },
  { icon: Globe,      label: "Boards",  href: "/boards" },
  { icon: Zap,        label: "Earn",    href: "/staking" },
  { icon: PlusCircle, label: "Create",  href: "/creator-studio" },
  { icon: User,       label: "Profile", href: "/profile" },
];

export function MobileBottomNav() {
  const [location] = useLocation();
  const modalOpen = useModalOpen();
  if (modalOpen) return null;
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 overflow-x-hidden md:hidden safe-area-pb" data-testid="mobile-bottom-nav">
      <div className="absolute inset-0 border-t border-white/10 bg-[#080b12]/95 backdrop-blur-xl" />
      <div className="relative flex h-16 items-center justify-around px-1">
        {TABS.map(tab => {
          const isActive = location === tab.href || (tab.href !== "/" && location.startsWith(tab.href));
          const isCreate = tab.href === "/creator-studio";
          return (
            <Link key={tab.href} href={tab.href}>
              <button className={`relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors duration-150 active:scale-95 ${
                isCreate
                  ? "bg-cyan-500 text-slate-950"
                  : isActive
                  ? "text-cyan-300"
                  : "text-slate-500 hover:text-slate-300"
              }`}>
                <tab.icon className={`relative h-5 w-5 ${isCreate ? "text-slate-950" : ""}`} />
                <span className={`relative text-[10px] font-medium leading-none ${isCreate ? "text-slate-950" : ""}`}>{tab.label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

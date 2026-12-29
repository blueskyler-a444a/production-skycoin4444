import { Link, useLocation } from "wouter";
import {
  Heart, MessageSquare, Hash, Gamepad2, ShoppingBag, Coins, Globe,
  Radio, Sparkles, GraduationCap, BarChart3, Gift, LayoutDashboard, Video,
} from "lucide-react";

export const AREA_SHORTCUTS = [
  { label: "HOPE AI", href: "/ai", icon: Sparkles },
  { label: "Market", href: "/market", icon: ShoppingBag },
  { label: "Crypto", href: "/crypto", icon: Coins },
  { label: "Learn", href: "/learn", icon: GraduationCap },
  { label: "Community", href: "/community", icon: Globe },
  { label: "Games", href: "/games", icon: Gamepad2 },
  { label: "Wallet", href: "/wallet", icon: Coins },
  { label: "Litty Lounge", href: "/boards/litty", icon: Hash },
] as const;

export function AreaShortcutBar() {
  const [location] = useLocation();
  return (
    <div className="overflow-x-auto border-b border-white/5 bg-[#07090d]/90" data-testid="area-shortcut-bar">
      <div className="mx-auto flex max-w-screen-xl gap-1.5 px-2 py-1.5">
        {AREA_SHORTCUTS.map((item) => {
          const path = item.href.split("#")[0];
          const active = location === path || (path !== "/" && location.startsWith(path));
          return (
            <Link key={item.label} href={item.href}>
              <span
                data-hawking-target={`area-${item.label}`}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  active ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-100" : "border-white/10 text-slate-300 hover:text-white"
                }`}
              >
                <item.icon className="h-3 w-3" />
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

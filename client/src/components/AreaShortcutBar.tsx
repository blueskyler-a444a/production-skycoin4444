import { Link, useLocation } from "wouter";
import {
  Heart, MessageSquare, Hash, Gamepad2, ShoppingBag, Coins, Globe,
  Radio, Sparkles, GraduationCap, BarChart3, Gift, LayoutDashboard, Video,
} from "lucide-react";

export const AREA_SHORTCUTS = [
  { label: "Dating & Spoil", href: "/dating", icon: Heart },
  { label: "Try Spoil", href: "/dating#spoil", icon: Gift },
  { label: "Date Raffle 500", href: "/dating#raffle", icon: Gift },
  { label: "Tip 500", href: "/dating#tip", icon: Gift },
  { label: "Messages & Calls", href: "/messages", icon: MessageSquare },
  { label: "Boards", href: "/boards", icon: Hash },
  { label: "Litty Lounge", href: "/boards/litty", icon: Hash },
  { label: "Hangouts", href: "/hangouts", icon: Radio },
  { label: "SkyReels", href: "/reels", icon: Video },
  { label: "Gaming", href: "/gaming", icon: Gamepad2 },
  { label: "Super Shop", href: "/shop", icon: ShoppingBag },
  { label: "Token Store", href: "/token-store", icon: Coins },
  { label: "Social", href: "/social", icon: Globe },
  { label: "Live", href: "/live", icon: Radio },
  { label: "HOPE AI", href: "/hope-ai", icon: Sparkles },
  { label: "Sky School", href: "/school", icon: GraduationCap },
  { label: "Economy", href: "/economy", icon: BarChart3 },
  { label: "Charity", href: "/charity", icon: Heart },
  { label: "Squads", href: "/squads", icon: Gift },
  { label: "Chests", href: "/chests", icon: Gift },
  { label: "Bounties", href: "/bounties", icon: Coins },
  { label: "Impact Map", href: "/impact-map", icon: Globe },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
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

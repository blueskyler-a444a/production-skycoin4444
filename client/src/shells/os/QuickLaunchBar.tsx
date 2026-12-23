/**
 * QuickLaunchBar — former secondary destinations, now opened from the Explore drawer.
 * Kept as a data source so tests and the header share one destination list.
 */
import { useLocation } from "wouter";
import {
  Rocket, Heart, Gamepad2, GraduationCap, Radio, Globe,
  Newspaper, Compass, Sparkles, Coins, ShoppingBag, Star,
  ChevronRight, MessageSquare, Hash, BarChart3, LayoutDashboard,
} from "lucide-react";

export const QUICK_GROUPS = [
  {
    id: "investors",
    label: "Investor preview",
    icon: Rocket,
    href: "/investor-portal",
  },
  {
    id: "dating",
    label: "Dating & Spoil",
    icon: Heart,
    href: "/dating",
  },
  {
    id: "messages",
    label: "Messages",
    icon: MessageSquare,
    href: "/messages",
  },
  {
    id: "boards",
    label: "Boards",
    icon: Hash,
    href: "/boards",
  },
  {
    id: "charity",
    label: "Charity",
    icon: Heart,
    href: "/charity",
  },
  {
    id: "gaming",
    label: "Gaming",
    icon: Gamepad2,
    href: "/gaming",
  },
  {
    id: "school",
    label: "SkySchool",
    icon: GraduationCap,
    href: "/school",
  },
  {
    id: "live",
    label: "Live",
    icon: Radio,
    href: "/live",
  },
  {
    id: "social",
    label: "Social",
    icon: Globe,
    href: "/social",
  },
  {
    id: "feed",
    label: "Feed",
    icon: Newspaper,
    href: "/feed",
  },
  {
    id: "discover",
    label: "Discover",
    icon: Compass,
    href: "/explore",
  },
  {
    id: "hope-ai",
    label: "HOPE AI",
    icon: Sparkles,
    href: "/hope-ai",
  },
  {
    id: "crypto",
    label: "Crypto",
    icon: Coins,
    href: "/crypto-hub",
  },
  {
    id: "marketplace",
    label: "Marketplace",
    icon: ShoppingBag,
    href: "/shop",
  },
  {
    id: "token-store",
    label: "Token Store",
    icon: Coins,
    href: "/token-store",
  },
  {
    id: "economy",
    label: "Economy",
    icon: BarChart3,
    href: "/economy",
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    id: "creator",
    label: "Creator",
    icon: Star,
    href: "/creator-studio",
  },
] as const;

export function QuickLaunchBar() {
  const [location, navigate] = useLocation();

  return (
    <div className="hidden">
      <div className="mx-auto flex max-w-screen-xl items-center gap-1 overflow-x-auto px-4 py-1.5 scrollbar-hide lg:px-6">
        {QUICK_GROUPS.map((group) => {
          const Icon = group.icon;
          const isActive = location === group.href || location.startsWith(group.href + "/");

          return (
            <button
              key={group.id}
              onClick={() => navigate(group.href)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {group.label}
            </button>
          );
        })}

        <div className="mx-1 h-4 w-px shrink-0 bg-white/10" />

        <button
          onClick={() => navigate("/platform-map")}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
            location === "/platform-map"
              ? "bg-white/10 text-white"
              : "text-slate-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          All features
          <ChevronRight className="h-3 w-3 opacity-60" />
        </button>
      </div>
    </div>
  );
}

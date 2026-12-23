/**
 * QuickLaunchBar — compact secondary destinations under the primary header.
 * Kept as a quiet desktop row so the first screen stays focused on page content.
 */
import { useLocation } from "wouter";
import {
  Rocket, Heart, Gamepad2, GraduationCap, Radio, Globe,
  Newspaper, Compass, Sparkles, Coins, ShoppingBag, Star,
  ChevronRight,
} from "lucide-react";

const QUICK_GROUPS = [
  {
    id: "investors",
    label: "Investor preview",
    icon: Rocket,
    href: "/investor-portal",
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
    href: "/streaming",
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
    href: "/marketplace",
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
    <div className="sticky top-14 z-40 hidden border-b border-white/5 bg-[#080b12]/95 backdrop-blur-xl md:block">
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

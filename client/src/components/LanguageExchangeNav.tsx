import { Link, useLocation } from "wouter";

const LINKS = [
  { href: "/language-partners", label: "Partners" },
  { href: "/practice-sessions", label: "Sessions" },
  { href: "/progress-tracking", label: "Progress" },
  { href: "/teaching-opportunities", label: "Teaching" },
  { href: "/bounty-system", label: "Bounties" },
];

export function LanguageExchangeNav() {
  const [location] = useLocation();
  return (
    <nav aria-label="Language exchange" className="mb-6 flex flex-wrap gap-2">
      {LINKS.map((link) => {
        const active = location === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
                : "border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

import { Link } from "wouter";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type HubLink = {
  href: string;
  label: string;
  description: string;
};

export type HubAction = {
  href: string;
  label: string;
};

type EcosystemAreaHubProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  badge?: string;
  links: HubLink[];
  actions: HubAction[];
  note?: string;
};

export function EcosystemAreaHub({
  eyebrow,
  title,
  subtitle,
  badge,
  links,
  actions,
  note,
}: EcosystemAreaHubProps) {
  const { data: charityStats } = trpc.charity.stats.useQuery();
  const { data: impactSummary } = trpc.ecosystemPillars.impact.useQuery();

  const stats = [
    { label: "Active campaigns", value: String(charityStats?.activeCampaigns ?? "—") },
    { label: "Total campaigns", value: String(charityStats?.totalCampaigns ?? "—") },
    { label: "Impact points", value: String(impactSummary?.totalPoints ?? "—") },
  ];

  return (
    <div className="cyber-shell min-h-[70vh] overflow-x-hidden bg-[#07090d] px-4 py-8 text-slate-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="rounded-3xl border border-[#00ff9d]/20 bg-[#10141c] p-6 shadow-[0_0_40px_rgba(0,255,157,0.08)]">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#00ff9d]">{eyebrow}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-white">{title}</h1>
            {badge ? (
              <Badge className="border border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#f59e0b]">{badge}</Badge>
            ) : null}
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">{subtitle}</p>
          {note ? <p className="mt-2 text-xs text-slate-500">{note}</p> : null}
        </header>

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Charity impact stats">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-500">{stat.label}</p>
              <p className="mt-2 flex items-center gap-2 text-2xl font-semibold text-white">
                <Heart className="h-4 w-4 text-[#f59e0b]" />
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        <section className="grid gap-3 md:grid-cols-2">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              <div className="group flex h-full cursor-pointer flex-col rounded-2xl border border-white/10 bg-[#10141c] p-4 transition hover:border-[#00ff9d]/40">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base font-semibold text-white">{link.label}</h2>
                  <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:text-[#00ff9d]" />
                </div>
                <p className="mt-2 text-sm text-slate-400">{link.description}</p>
              </div>
            </Link>
          ))}
        </section>

        <section className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <Button key={action.href} asChild className="bg-[#00ff9d] text-slate-950 hover:bg-[#00ff9d]/90">
              <Link href={action.href}>
                <Sparkles className="mr-2 h-4 w-4" />
                {action.label}
              </Link>
            </Button>
          ))}
        </section>
      </div>
    </div>
  );
}

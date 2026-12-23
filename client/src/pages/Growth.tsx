import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { TrendingUp, Users, DollarSign, Target, Rocket, Share2, Gift, Star, ArrowRight, BarChart3, Zap } from "lucide-react";

const GROWTH_CHANNELS = [
  { icon: Share2, label: "Community referrals", desc: "A referral program can be tested after attribution, abuse prevention, and reward terms are implemented.", reward: "Not enabled", href: "/referrals", color: "text-primary" },
  { icon: Gift, label: "Learning challenges", desc: "Optional challenges can recognize effort with non-cash progress markers. No token airdrop is promised.", reward: "Product concept", href: "/school", color: "text-accent" },
  { icon: Star, label: "Creator discovery", desc: "Help creators reach interested communities. Paid incentives require published terms and a funded program.", reward: "Not enabled", href: "/creator-studio", color: "text-warning" },
  { icon: Rocket, label: "Pilot partners", desc: "Invite early users and partners to test the experience and provide structured feedback.", reward: "Feedback pilot", href: "/enterprise", color: "text-success" },
];

export default function Growth() {
  return (
    <div className="container py-8 max-w-5xl animate-page-in">
      <PageHeader backHref="/analytics" icon={TrendingUp} title="Growth Hub" subtitle="Referrals, incentives, and growth programs to accelerate your journey" badge="Preview" />
      <div className="rounded-xl border border-border/60 bg-card p-4 mb-8">
        <h2 className="font-semibold mb-1">Growth measurement status</h2>
        <p className="text-sm text-muted-foreground">No verified user, revenue, conversion, or retention figures are published in this preview. Metrics will appear after analytics instrumentation is validated with real, privacy-conscious data.</p>
      </div>
      <div className="grid md:grid-cols-2 gap-4 mb-8">
        {GROWTH_CHANNELS.map(ch => (
          <div key={ch.label} className="card p-5 hover:border-primary/40 transition-all duration-200">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <ch.icon className={`w-5 h-5 ${ch.color}`} />
              </div>
              <div className="flex-1">
                <div className="font-semibold mb-1">{ch.label}</div>
                <p className="text-sm text-muted-foreground mb-2">{ch.desc}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-primary bg-primary/10 px-2 py-1 rounded">{ch.reward}</span>
                  <Link href={ch.href}><Button size="sm" variant="outline" className="text-xs gap-1">Join <ArrowRight className="w-3 h-3" /></Button></Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="card p-6 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/30">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-bold mb-1">Referral program preview</h3>
            <p className="text-sm text-muted-foreground">Referral tracking and reward terms are not active yet. No commission is promised.</p>
          </div>
          <div className="flex gap-2">
            <div className="px-4 py-2 bg-secondary rounded-lg font-mono text-sm">Referral link unavailable</div>
            <Button className="btn-primary gap-2" disabled><Share2 className="w-4 h-4" />Not enabled</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

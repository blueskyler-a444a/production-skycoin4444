import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp, DollarSign, Users, Target, Shield, Zap, BarChart3,
  CheckCircle, ArrowRight, Building2, Globe, Lock, Network,
  Briefcase, Star, ChevronRight, Phone, Mail, Calendar,
  Award, PieChart, LineChart, Activity
} from "lucide-react";

function UnpublishedMetricsCard() {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-6 space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
          <BarChart3 className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-bold text-foreground">Commercial metrics unpublished</h3>
          <p className="text-xs text-muted-foreground">No ARR, valuation, pipeline, or retention figures are independently verified.</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        This page is an enterprise product preview. It is not an offer, a fundraising target, or a measured operating result.
      </p>
    </div>
  );
}

// ─── Pricing Tiers ────────────────────────────────────────────
const PRICING_TIERS = [
  {
    name: "Starter",
    priceLabel: "Unpublished",
    description: "Preview placeholder. No paid plan is offered.",
    color: "border-border",
    badge: null,
    features: [
      "Seat limits unpublished",
      "Core platform preview",
      "Analytics preview",
      "Support terms unpublished",
    ],
    cta: "Plan unavailable",
    href: "/investor",
  },
  {
    name: "Growth",
    priceLabel: "Unpublished",
    description: "Preview placeholder. No paid plan is offered.",
    color: "border-primary",
    badge: null,
    features: [
      "Seat limits unpublished",
      "Module availability unpublished",
      "SLA terms unpublished",
      "API limits unpublished",
    ],
    cta: "Plan unavailable",
    href: "/investor",
  },
  {
    name: "Enterprise",
    priceLabel: "Unpublished",
    description: "Preview placeholder. No paid plan is offered.",
    color: "border-accent",
    badge: null,
    features: [
      "Deployment terms unpublished",
      "Support terms unpublished",
      "SLA terms available only after monitoring and contract review",
      "Contract terms unpublished",
    ],
    cta: "Plan unavailable",
    href: "/investor",
  },
];

// ─── Moat Metrics ─────────────────────────────────────────────
const MOAT_METRICS = [
  {
    icon: Lock,
    title: "Switching Cost Index",
    value: "Unpublished",
    description: "Switching-cost claims are not independently measured",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: Network,
    title: "Network Effect Score",
    value: "Unpublished",
    description: "Network-effect claims are not independently measured",
    color: "text-accent",
    bg: "bg-accent/10",
  },
  {
    icon: Shield,
    title: "Data Moat Depth",
    value: "Unpublished",
    description: "Data-moat claims are not independently measured",
    color: "text-success",
    bg: "bg-success/10",
  },
  {
    icon: Zap,
    title: "Retention Rate",
    value: "Unpublished",
    description: "Retention is not independently measured",
    color: "text-warning",
    bg: "bg-warning/10",
  },
];

// ─── Sales Pipeline ───────────────────────────────────────────
const PIPELINE_STAGES = [
  { stage: "Awareness", count: 0, value: "Unpublished", color: "bg-muted" },
  { stage: "Qualified Lead", count: 0, value: "Unpublished", color: "bg-primary/40" },
  { stage: "Demo Scheduled", count: 0, value: "Unpublished", color: "bg-primary/60" },
  { stage: "Proposal Sent", count: 0, value: "Unpublished", color: "bg-primary/80" },
  { stage: "Closed Won", count: 0, value: "Unpublished", color: "bg-primary" },
];

// ─── B2B Modules ──────────────────────────────────────────────
const B2B_MODULES = [
  {
    icon: "🚚",
    name: "Logistics Optimizer",
    tagline: "Route optimization for delivery fleets",
    arr: "Unpublished",
    clients: 0,
    href: "/logistics",
    color: "from-primary/20 to-primary/5",
  },
  {
    icon: "📊",
    name: "Sentiment Pipeline",
    tagline: "Real-time brand intelligence & alerts",
    arr: "Unpublished",
    clients: 0,
    href: "/sentiment",
    color: "from-accent/20 to-accent/5",
  },
  {
    icon: "🎪",
    name: "Event Planner Pro",
    tagline: "Offline-first collaborative floor planning",
    arr: "Unpublished",
    clients: 0,
    href: "/event-planner",
    color: "from-success/20 to-success/5",
  },
  {
    icon: "🤖",
    name: "AI Engineer Suite",
    tagline: "12-bot autonomous coding platform",
    arr: "Unpublished",
    clients: 0,
    href: "/ai-engineer",
    color: "from-warning/20 to-warning/5",
  },
];

export default function Enterprise() {
  const [activeTab, setActiveTab] = useState<"overview" | "pricing" | "moat" | "pipeline">("overview");

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="relative container mx-auto px-4 py-20 text-center">
          <Badge className="mb-6 bg-primary/20 text-primary border-primary/30 px-4 py-1.5">
            <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
            Enterprise preview
          </Badge>
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            <span className="text-foreground">Enterprise</span>{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              preview
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-10 leading-relaxed">
            Commercial targets, valuation, pipeline, and retention figures are unpublished.
            This page does not offer a token sale, investment, or verified operating results.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 h-12 text-base font-semibold" asChild>
              <Link href="/signup">Create an account <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" className="border-border/50 px-8 h-12 text-base" asChild>
              <Link href="/investor">View project briefing</Link>
            </Button>
          </div>
          {/* Key metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-4xl mx-auto">
            {[
              { label: "ARR", value: "Unpublished", icon: DollarSign },
              { label: "Valuation", value: "Unpublished", icon: TrendingUp },
              { label: "Multiple", value: "Unpublished", icon: BarChart3 },
              { label: "Clients", value: "Unpublished", icon: Users },
            ].map(m => (
              <div key={m.label} className="rounded-2xl border border-border/50 bg-card/50 backdrop-blur p-4">
                <m.icon className="h-5 w-5 text-primary mb-2 mx-auto" />
                <div className="text-2xl font-black text-foreground">{m.value}</div>
                <div className="text-xs text-muted-foreground">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Navigation */}
      <div className="sticky top-16 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4">
          <div className="flex gap-1 py-2">
            {(["overview", "pricing", "moat", "pipeline"] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                  activeTab === tab
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12 space-y-16">

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-12">
            {/* ARR Calculator */}
            <div className="grid lg:grid-cols-2 gap-8">
              <UnpublishedMetricsCard />
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-foreground">Diligence notes</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Revenue, valuation multiples, and client counts are not published from this repository snapshot.
                </p>
                <div className="space-y-3">
                  {[
                    { route: "Product status", detail: "Early-access evaluation candidate; not a live commercial launch", icon: Building2, color: "text-primary" },
                    { route: "Financial features", detail: "Payments, payouts, staking, and token sales remain disabled", icon: Globe, color: "text-accent" },
                    { route: "Independent review", detail: "Security, legal, and commercial diligence are still required", icon: Target, color: "text-success" },
                  ].map(r => (
                    <div key={r.route} className="flex items-start gap-3 p-4 rounded-xl border border-border/50 bg-card/50">
                      <r.icon className={`h-5 w-5 mt-0.5 ${r.color}`} />
                      <div>
                        <div className="font-semibold text-foreground text-sm">{r.route}</div>
                        <div className="text-xs text-muted-foreground">{r.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* B2B Modules */}
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">Enterprise Modules</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {B2B_MODULES.map(m => (
                  <Link key={m.name} href={m.href}>
                    <div className={`rounded-2xl border border-border/50 bg-gradient-to-br ${m.color} p-5 cursor-pointer hover:border-primary/50 transition-all group`}>
                      <div className="text-3xl mb-3">{m.icon}</div>
                      <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{m.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1 mb-4">{m.tagline}</p>
                      <div className="flex justify-between text-xs">
                        <div>
                          <div className="font-bold text-primary">{m.arr}</div>
                          <div className="text-muted-foreground">Target ARR</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-foreground">{m.clients}</div>
                          <div className="text-muted-foreground">Target Clients</div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Distribution Engine */}
            <div className="rounded-2xl border border-border/50 bg-card p-8">
              <h2 className="text-2xl font-bold text-foreground mb-2">Distribution Engine</h2>
              <p className="text-muted-foreground mb-8">Distribution and sales metrics are unpublished. This preview is not a fundraising pitch.</p>
              <div className="grid md:grid-cols-3 gap-6">
                {[
                  {
                    step: "01",
                    title: "Founder-Led Sales",
                    desc: "Personally pitch first 10 customers. Understand objections. Refine product-market fit.",
                    icon: Phone,
                    color: "text-primary",
                  },
                  {
                    step: "02",
                    title: "Repeatable Playbook",
                    desc: "Outbound conversion and lifetime-value claims are unpublished.",
                    icon: Activity,
                    color: "text-accent",
                  },
                  {
                    step: "03",
                    title: "Hire to Delegate",
                    desc: "Operating roles and fundraising status are unpublished.",
                    icon: Users,
                    color: "text-success",
                  },
                ].map(s => (
                  <div key={s.step} className="relative">
                    <div className="text-5xl font-black text-border/30 absolute -top-2 -left-2">{s.step}</div>
                    <div className="relative pl-4">
                      <s.icon className={`h-6 w-6 ${s.color} mb-3`} />
                      <h3 className="font-bold text-foreground mb-2">{s.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Pricing Tab */}
        {activeTab === "pricing" && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-foreground mb-3">Enterprise Pricing</h2>
              <p className="text-muted-foreground">Listed prices are preview placeholders. No paid enterprise plan is currently offered.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {PRICING_TIERS.map(tier => (
                <div
                  key={tier.name}
                  className={`rounded-2xl border-2 ${tier.color} bg-card p-6 relative flex flex-col`}
                >
                  {tier.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-primary-foreground px-3 py-1">{tier.badge}</Badge>
                    </div>
                  )}
                  <div className="mb-6">
                    <h3 className="text-xl font-bold text-foreground">{tier.name}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{tier.description}</p>
                    <div className="mt-4">
                      <span className="text-3xl font-black text-foreground">{tier.priceLabel}</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      No monthly or annual price is published
                    </div>
                  </div>
                  <ul className="space-y-2.5 flex-1 mb-6">
                    {tier.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                        <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className={tier.name === "Growth" ? "bg-primary text-primary-foreground hover:bg-primary/90" : ""}
                    variant={tier.name === "Growth" ? "default" : "outline"}
                    asChild
                  >
                    <Link href={tier.href}>{tier.cta} <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
                </div>
              ))}
            </div>
            <div className="text-center text-sm text-muted-foreground">
              No paid plan, free trial, or SLA is currently offered.
            </div>
          </div>
        )}

        {/* Moat Tab */}
        {activeTab === "moat" && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">Defensibility Moat</h2>
              <p className="text-muted-foreground">Moat, retention, and valuation claims are unpublished until independently measured.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {MOAT_METRICS.map(m => (
                <div key={m.title} className="rounded-2xl border border-border/50 bg-card p-5">
                  <div className={`h-10 w-10 rounded-xl ${m.bg} flex items-center justify-center mb-4`}>
                    <m.icon className={`h-5 w-5 ${m.color}`} />
                  </div>
                  <div className={`text-3xl font-black ${m.color} mb-1`}>{m.value}</div>
                  <div className="font-semibold text-foreground text-sm mb-1">{m.title}</div>
                  <div className="text-xs text-muted-foreground">{m.description}</div>
                </div>
              ))}
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  title: "Proprietary Data Moat",
                  icon: PieChart,
                  color: "text-primary",
                  bg: "bg-primary/10",
                  points: [
                    "User-behavior datasets are unpublished",
                    "Sentiment coverage is not independently verified",
                    "Delivery-volume claims are unpublished",
                    "Event-volume claims are unpublished",
                  ],
                },
                {
                  title: "Network Effect Engine",
                  icon: Network,
                  color: "text-accent",
                  bg: "bg-accent/10",
                  points: [
                    "Recommendation quality is not independently measured",
                    "Community benchmarks are unpublished",
                    "Marketplace liquidity is disabled while financial features are off",
                    "Review volume is unpublished",
                  ],
                },
                {
                  title: "Switching Cost Architecture",
                  icon: Lock,
                  color: "text-success",
                  bg: "bg-success/10",
                  points: [
                    "Deep CRM and workflow integrations",
                    "Historical data locked in platform",
                    "Team training investment",
                    "Custom AI models trained on their data",
                  ],
                },
              ].map(m => (
                <div key={m.title} className="rounded-2xl border border-border/50 bg-card p-6">
                  <div className={`h-10 w-10 rounded-xl ${m.bg} flex items-center justify-center mb-4`}>
                    <m.icon className={`h-5 w-5 ${m.color}`} />
                  </div>
                  <h3 className="font-bold text-foreground mb-4">{m.title}</h3>
                  <ul className="space-y-2">
                    {m.points.map(p => (
                      <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <ChevronRight className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pipeline Tab */}
        {activeTab === "pipeline" && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">Sales Pipeline</h2>
              <p className="text-muted-foreground">Pipeline counts and deal values are unpublished. This is not a live CRM.</p>
            </div>
            <div className="rounded-2xl border border-border/50 bg-card p-6">
              <div className="space-y-3">
                {PIPELINE_STAGES.map((stage, i) => (
                  <div key={stage.stage} className="flex items-center gap-4">
                    <div className="w-32 text-sm font-medium text-foreground">{stage.stage}</div>
                    <div className="flex-1 h-8 rounded-lg bg-secondary/50 overflow-hidden">
                      <div
                        className={`h-full ${stage.color} rounded-lg flex items-center justify-end pr-3 transition-all duration-700`}
                        style={{ width: `${100 - i * 18}%` }}
                      >
                        <span className="text-xs font-bold text-foreground">{stage.count}</span>
                      </div>
                    </div>
                    <div className="w-24 text-right text-sm font-bold text-primary">{stage.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border/50 bg-card p-6 text-sm text-muted-foreground">
              Demo booking, proposal generation, contract close, and sales outreach are unavailable in this preview.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

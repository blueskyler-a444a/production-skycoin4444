import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertTriangle, Brain, GraduationCap, Gamepad2, Users, Radio, ShieldCheck, FileText, ArrowRight } from "lucide-react";

const PRODUCT_AREAS = [
  { icon: Brain, title: "HOPE AI", description: "A bounded assistant for tutoring, explanations, brainstorming, and project planning." },
  { icon: GraduationCap, title: "Learning", description: "Short lessons, quizzes, language practice, and skill-building journeys." },
  { icon: Gamepad2, title: "Games", description: "Casual, skill-based games designed for friendly play and learning." },
  { icon: Users, title: "Social", description: "Communities, creator publishing, profiles, and safer discovery." },
  { icon: Radio, title: "Live", description: "A developing foundation for creator broadcasts and community events." },
  { icon: ShieldCheck, title: "Identity & trust", description: "PGP signed-challenge login is implemented. Registration stays disabled by default until ENABLE_PGP_REGISTRATION=true and recovery is independently reviewed." },
];

export default function InvestorPortal() {
  return (
    <div className="container max-w-6xl py-10">
      <PageHeader
        backHref="/"
        icon={FileText}
        title="Investor & Partner Briefing"
        subtitle="Independent project · development / early-access preparation"
      />

      <Card className="p-6 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-1">No token sale or investment offer is open</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              This page is product information, not an offer to sell securities or cryptocurrency. No SKYCOIN4444 price, token allocation, presale, airdrop, yield, valuation, revenue, or return is being represented as verified. DOGE and the TRUMP token are independent external assets; SKYCOIN4444 is not affiliated with or endorsed by their issuers, Donald Trump, Elon Musk, or any government.
            </p>
          </div>
        </div>
      </Card>

      <section className="grid md:grid-cols-2 gap-4 mt-8">
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-2">The product thesis</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            SKYCOIN4444 aims to bring learning, language exchange, casual games, social communities, creator experiences, live events, and a helpful AI companion into one welcoming product. The core experience should be useful without requiring a wallet or a cryptocurrency purchase.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="text-xl font-bold mb-2">Current status</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The repository contains a substantial application codebase, but code presence is not proof that every module works. A clean dependency install, CI build, end-to-end test suite, operational monitoring, and independent security review are still required before production launch.
          </p>
        </Card>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold mb-4">Product areas</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRODUCT_AREAS.map((area) => (
            <Card key={area.title} className="p-5">
              <area.icon className="w-6 h-6 text-primary mb-3" />
              <h3 className="font-semibold mb-1">{area.title}</h3>
              <p className="text-sm text-muted-foreground">{area.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold mb-4">Diligence milestones</h2>
        <div className="space-y-3">
          {[
            "Reproducible install, typecheck, tests, and production build in CI.",
            "One polished end-to-end journey each for learning, language exchange, games, social, and HOPE AI.",
            "PGP proof-of-possession enrollment, browser signing, revocation, and recovery reviewed independently.",
            "Privacy, moderation, abuse reporting, backups, restore drills, monitoring, and incident response verified.",
            "Measured operating costs and user research before making growth, valuation, or revenue claims.",
          ].map((item, index) => (
            <div key={item} className="flex gap-3 rounded-xl border border-border/60 bg-card p-4">
              <span className="text-sm font-mono text-primary">0{index + 1}</span>
              <p className="text-sm text-muted-foreground">{item}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3 mt-10">
        <Link href="/ecosystem"><Button>Explore the product <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
        <Link href="/hope-ai"><Button variant="outline">Explore HOPE AI</Button></Link>
      </div>
    </div>
  );
}

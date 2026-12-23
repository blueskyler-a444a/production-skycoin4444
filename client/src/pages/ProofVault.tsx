import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldCheck, AlertTriangle, ArrowRight } from "lucide-react";

export default function ProofVault() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/" icon={ShieldCheck} title="Transparency & Evidence" subtitle="Public verification hub · evidence integrations are not yet connected" badge="Evidence pending" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No independent audit or financial statement is claimed</h2>
            <p className="text-sm text-muted-foreground">Historical wallet counts, token supply, revenue, treasury balances, uptime, and audit badges were sample values, not verified evidence. They have been removed from this view. No third-party smart-contract, financial, SOC 2, or penetration-test certification is claimed.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          {[
            ["Source code", "Repository contents are available for technical review; code presence is not proof of a successful production build."],
            ["Security", "PGP signed-challenge login is implemented. Registration stays gated by ENABLE_PGP_REGISTRATION, which defaults to false in production. Financial operations remain disabled pending independent review."],
            ["Financial records", "No token sale, real-money checkout, custody, staking, swaps, or payouts are enabled in this preview."],
            ["Operations", "Uptime, latency, incident history, and recovery metrics require external monitoring and reproducible reports."],
          ].map(([title, description]) => (
            <div key={title} className="rounded-xl border border-border/60 bg-background/70 p-4">
              <div className="font-medium mb-1">{title}</div>
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/investor-portal"><Button>Review diligence milestones <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/security"><Button variant="outline">Security status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

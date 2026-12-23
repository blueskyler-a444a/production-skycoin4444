import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldAlert, Waves, ArrowRight } from "lucide-react";

export default function DeFi() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/crypto" icon={Waves} title="DeFi Integrations" subtitle="Research and interface preview · no DeFi protocol is connected" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No liquidity, yield, or staking is available</h2>
            <p className="text-sm text-muted-foreground">Previous sample TVL, APY, market volume, and risk labels were not verified and have been removed. No DEX, lending market, staking contract, liquidity pool, or yield provider is connected. Do not deposit funds through this preview.</p>
          </div>
        </div>
        <div className="rounded-xl bg-background/70 border border-border/60 p-4 mt-6">
          <div className="font-medium">Before any future integration</div>
          <p className="text-sm text-muted-foreground mt-1">Require a documented threat model, verified contract addresses, independent audits, risk disclosures, monitoring, and a legal review. No return or APY should be advertised without substantiated terms.</p>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/crypto"><Button>Digital asset preview <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

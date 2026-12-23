import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Lock, ShieldAlert, Wallet, ArrowRight } from "lucide-react";

export default function StakingPortal() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader
        backHref="/crypto"
        icon={Lock}
        title="Staking"
        subtitle="Feature preview · no deposits, lockups, or yield are enabled"
      />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="text-lg font-semibold mb-2">Staking is disabled</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              This build does not operate an audited staking contract or a verified rewards program. Previous sample APY, pool, and TVL figures are not offers and should not be relied on. No funds can be deposited or locked through this page.
            </p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <Wallet className="w-5 h-5 text-primary mb-2" />
            <div className="font-medium">No custody</div>
            <p className="text-xs text-muted-foreground mt-1">No wallet deposits, asset transfers, or token custody are enabled.</p>
          </div>
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <Lock className="w-5 h-5 text-primary mb-2" />
            <div className="font-medium">No promised yield</div>
            <p className="text-xs text-muted-foreground mt-1">No APY, rewards, returns, or lockup terms are currently offered.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/crypto"><Button>View digital asset preview <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/ecosystem"><Button variant="outline">Explore the ecosystem</Button></Link>
        </div>
      </Card>
    </div>
  );
}

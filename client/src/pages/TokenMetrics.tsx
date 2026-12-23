import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Coins, ShieldAlert, ArrowRight } from "lucide-react";

export default function TokenMetrics() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/crypto" icon={Coins} title="SKYCOIN4444 Progress Metrics" subtitle="Internal product concepts · no issued token or verified on-chain metrics" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No token price or tokenomics are being published</h2>
            <p className="text-sm text-muted-foreground">SKY4 is an in-app progress concept in this preview, not a verified on-chain cryptocurrency. There is no verified price, market capitalization, circulating supply, holder count, staking total, burn rate, APY, vesting schedule, or token sale to report.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <div className="font-medium">Learning progress</div>
            <p className="text-xs text-muted-foreground mt-1">Future progress markers should reward practice and contribution, not imply financial value.</p>
          </div>
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <div className="font-medium">External assets</div>
            <p className="text-xs text-muted-foreground mt-1">DOGE and TRUMP are separate external assets and require verified integrations before data can be shown.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/investor-portal"><Button>Project status <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/crypto"><Button variant="outline">Wallet preview</Button></Link>
        </div>
      </Card>
    </div>
  );
}

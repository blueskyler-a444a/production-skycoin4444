import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PieChart, ShieldAlert, Wallet, ArrowRight } from "lucide-react";

export default function Portfolio() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/wallet" icon={PieChart} title="Portfolio" subtitle="Portfolio preview · no verified wallet or market-data provider is connected" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">Holdings and performance are unavailable</h2>
            <p className="text-sm text-muted-foreground">This build does not have a verified wallet connection or live market-data source. Sample holdings, balances, prices, allocations, profit/loss, and historical returns have been removed so demo data cannot be mistaken for real assets.</p>
          </div>
        </div>
        <div className="rounded-xl bg-background/70 border border-border/60 p-4 mt-6">
          <Wallet className="w-5 h-5 text-primary mb-2" />
          <div className="font-medium">No assets are being displayed</div>
          <p className="text-xs text-muted-foreground mt-1">A future portfolio view will identify each asset by verified network and contract/address, show the source and timestamp of each quote, and clearly mark stale or unavailable data.</p>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/crypto"><Button>Digital asset preview <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

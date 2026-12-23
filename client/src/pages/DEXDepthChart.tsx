import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Activity, ShieldAlert, ArrowRight } from "lucide-react";

export default function DEXDepthChart() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/crypto" icon={Activity} title="Market Data & Liquidity" subtitle="Exchange interface preview · no exchange or quote provider is connected" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No live order book or liquidity data</h2>
            <p className="text-sm text-muted-foreground">Previous sample charts and invented market prices, volumes, and liquidity values have been removed. No decentralized exchange, order book, liquidity pool, or trading route is connected in this build.</p>
          </div>
        </div>
        <div className="rounded-xl bg-background/70 border border-border/60 p-4 mt-6">
          <div className="font-medium">Future integration requirements</div>
          <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc pl-5">
            <li>Verified asset contract and network identifiers.</li>
            <li>Documented market-data provider and quote timestamps.</li>
            <li>Stale-data warnings and source attribution.</li>
            <li>Independent wallet and smart-contract security review.</li>
          </ul>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/crypto"><Button>Digital asset preview <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeftRight, ShieldAlert, ArrowRight } from "lucide-react";

export default function TokenSwap() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/crypto" icon={ArrowLeftRight} title="Token Swap" subtitle="Swap interface preview · no exchange or quote provider is connected" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">Swaps are disabled</h2>
            <p className="text-sm text-muted-foreground">No live quote, slippage estimate, routing path, liquidity source, or token exchange is connected. No DOGE, TRUMP, SKY4, or other asset can be swapped through this preview. Previous sample quotes and token prices have been removed.</p>
          </div>
        </div>
        <div className="rounded-xl border border-border/60 bg-background/70 p-4 mt-6">
          <div className="font-medium">Requirements before launch</div>
          <ul className="text-sm text-muted-foreground mt-2 list-disc pl-5 space-y-1">
            <li>Verified network and token contract identifiers.</li>
            <li>Audited quote and routing integration with stale-price protection.</li>
            <li>Transaction simulation, slippage limits, and explicit wallet approval.</li>
            <li>Independent smart-contract review and incident procedures.</li>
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

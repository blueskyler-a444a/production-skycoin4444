import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Activity, ShieldAlert, ArrowRight } from "lucide-react";

export default function TradingTerminal() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/trading" icon={Activity} title="Trading Terminal" subtitle="Order-entry interface preview · live trading is disabled" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No live quotes or order execution</h2>
            <p className="text-sm text-muted-foreground">Sample prices, volumes, charts, strategy returns, and order-entry controls have been removed. No exchange, broker, market-data provider, or wallet execution path is connected. Financial features remain disabled by default on the server.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/crypto"><Button>Digital asset preview <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

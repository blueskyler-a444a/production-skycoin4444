import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { TrendingUp, TrendingDown, BarChart3, Zap, Bot, Activity, DollarSign, ArrowRight, RefreshCw, Target } from "lucide-react";

const PAIRS = ["BTC/USDT", "ETH/USDT", "DOGE/USDT", "TRUMP/USDT"];

export default function Trading() {
  return (
    <div className="container py-8 max-w-6xl animate-page-in">
      <PageHeader backHref="/dashboard" icon={TrendingUp} title="Trading Terminal" subtitle="Trading interface preview · no live market feed or real-money orders are connected"
        actions={<Link href="/trade-room"><Button className="btn-primary gap-2"><Zap className="w-4 h-4" />Open Paper Lab</Button></Link>}
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={DollarSign} label="Portfolio Value" value="Not connected" color="primary" />
        <StatCard icon={TrendingUp} label="24h P&L" value="Unavailable" color="success" />
        <StatCard icon={Activity} label="Open Orders" value="Disabled" color="accent" />
        <StatCard icon={Bot} label="Active Bots" value="Disabled" color="warning" />
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-semibold mb-2 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" />Market Watchlist</h3>
          <p className="text-sm text-muted-foreground mb-4">Symbols below are examples only. No quote provider is connected, so no prices or percentage changes are shown.</p>
          <div className="divide-y divide-border/50">
            {PAIRS.map(pair => (
              <div key={pair} className="flex items-center justify-between py-3">
                <div className="font-mono font-semibold text-sm">{pair}</div>
                <Badge variant="outline">Quote unavailable</Badge>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Bot className="w-5 h-5 text-primary" />Strategy Concepts</h3>
            {["Grid Trading","DCA Bot","Momentum","Arbitrage","Mean Reversion"].map(b => (
              <div key={b} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
                <span className="text-sm">{b}</span>
                <Button size="sm" variant="ghost" className="text-xs" disabled>Unavailable</Button>
              </div>
            ))}
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Target className="w-5 h-5 text-primary" />Quick Trade</h3>
            <p className="text-sm text-muted-foreground mb-3">Wallet custody, deposits, and order execution are disabled in this preview.</p>
            <Button className="btn-primary w-full gap-2" disabled><Zap className="w-4 h-4" />Trading disabled</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

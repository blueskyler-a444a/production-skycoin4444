import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/PageHeader";
import { Coins, ShieldAlert, ExternalLink, ArrowRight } from "lucide-react";

const ASSETS = [
  { symbol: "SKY4", title: "SKYCOIN4444 progress unit", status: "In-app concept", note: "Not an issued or priced cryptocurrency. No sale, allocation, or monetary value is offered." },
  { symbol: "DOGE", title: "Dogecoin", status: "External asset · not connected", note: "Independent cryptocurrency. Any future display requires verified market data and asset identity." },
  { symbol: "TRUMP", title: "TRUMP token", status: "External asset · not connected", note: "Independent external asset. SKYCOIN4444 does not issue it or claim affiliation or endorsement." },
];

export default function ICOLaunchpad() {
  return (
    <div className="container max-w-5xl py-10">
      <PageHeader backHref="/crypto" icon={Coins} title="Digital Asset Integrations" subtitle="Asset information preview · no token sale or trading is enabled" />
      <Card className="p-6 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-1">No ICO, presale, or public token offering is open</h2>
            <p className="text-sm text-muted-foreground">No token price, sale allocation, vesting promise, airdrop, staking return, or investment opportunity is being offered. Any future SKYCOIN4444 token proposal would require legal review, transparent issuer information, independently audited contracts, and a separate public disclosure.</p>
          </div>
        </div>
      </Card>
      <div className="grid md:grid-cols-3 gap-4 mt-6">
        {ASSETS.map((asset) => (
          <Card key={asset.symbol} className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono font-bold text-lg">{asset.symbol}</span>
              <Badge variant="outline">{asset.status}</Badge>
            </div>
            <h3 className="font-semibold mb-2">{asset.title}</h3>
            <p className="text-sm text-muted-foreground">{asset.note}</p>
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-8">
        <Link href="/investor-portal"><Button>Investor & partner brief <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
        <Link href="/crypto"><Button variant="outline">Wallet preview</Button></Link>
      </div>
    </div>
  );
}

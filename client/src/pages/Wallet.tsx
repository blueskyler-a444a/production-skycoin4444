import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Wallet as WalletIcon, ShieldAlert, ArrowRight } from "lucide-react";

export default function WalletPage() {
  const { data: economicMode } = trpc.economy.getMode.useQuery();

  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/" icon={WalletIcon} title="Wallet" subtitle="Wallet interface preview · no custody, deposits, or transfers are enabled" />
      <Card className="surface-card mt-6 p-6 md:p-8">
        <div className="status-chip mb-4">
          {economicMode?.simulationEnabled ? "Economic simulation available · real money disabled" : "Economic simulation disabled"}
        </div>
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-cyan-300 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">Simulation is separate from a real-money wallet</h2>
            <p className="text-sm text-muted-foreground">The in-app economic ledger can run with demo units for development and testing. Demo units have no cash value. This preview does not custody assets, generate deposit addresses, or enable deposits, withdrawals, or transfers. Historical platform-set prices and sample balances are not real asset quotes or holdings.</p>
          </div>
        </div>
        <div className="rounded-xl border border-border/60 bg-background/70 p-4 mt-6">
          <div className="font-medium">Wallet integrations remain gated</div>
          <p className="text-sm text-muted-foreground mt-1">A future non-custodial connection must verify the network, chain ID, asset contract, transaction preview, and signature request. Private keys and seed phrases must never be collected by SKYCOIN4444.</p>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/crypto"><Button>Digital asset preview <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/security"><Button variant="outline">Security requirements</Button></Link>
        </div>
      </Card>
    </div>
  );
}

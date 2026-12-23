import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CreditCard, ShieldAlert, ArrowRight } from "lucide-react";

export default function Payments() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/" icon={CreditCard} title="Payments" subtitle="Billing and checkout preview · payment processing is disabled" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="text-lg font-semibold mb-2">Checkout is not available</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              SKYCOIN4444 is not currently accepting card payments, bank transfers, cryptocurrency payments, subscriptions, donations, or payouts. No plan prices, service guarantees, refunds, or payment-provider security claims are being offered from this preview. Payment features will remain disabled until provider configuration, legal terms, support workflows, and end-to-end tests are complete.
            </p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <div className="font-medium">No charges</div>
            <p className="text-xs text-muted-foreground mt-1">No checkout sessions or payment collection should be initiated from this build.</p>
          </div>
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <div className="font-medium">No payouts</div>
            <p className="text-xs text-muted-foreground mt-1">Creator payouts, refunds, and escrow releases are disabled by default.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/ecosystem"><Button>Explore free experiences <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

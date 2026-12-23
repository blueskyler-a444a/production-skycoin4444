import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Vote, ShieldAlert, ArrowRight } from "lucide-react";

export default function TokenGovernance() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/" icon={Vote} title="Community Governance" subtitle="Governance concepts · no live token-weighted voting is enabled" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No live proposals or treasury votes</h2>
            <p className="text-sm text-muted-foreground">Earlier sample proposals, vote counts, passed statuses, and token-weighted governance examples were illustrative only. There is no verified DAO, treasury, or binding governance process connected in this preview.</p>
          </div>
        </div>
        <div className="rounded-xl bg-background/70 border border-border/60 p-4 mt-6">
          <div className="font-medium">Future community decision-making</div>
          <p className="text-sm text-muted-foreground mt-1">A future system should publish proposal rules, quorum, eligibility, conflict-of-interest disclosures, transparent vote records, and an appeal process before any decision can affect assets or platform policy.</p>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/community"><Button>Explore communities <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
        </div>
      </Card>
    </div>
  );
}

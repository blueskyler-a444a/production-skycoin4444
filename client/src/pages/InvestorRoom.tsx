import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, FileText, ArrowRight } from "lucide-react";

export default function InvestorRoom() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <PageHeader
          title="Project briefing"
          subtitle="No token sale, valuation, or investment offer is open"
          icon={FileText}
        />
        <Card className="bg-amber-500/10 border-amber-500/30">
          <CardContent className="p-6 flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
            <div className="space-y-3">
              <p className="font-semibold">Live investor metrics are disabled</p>
              <p className="text-sm text-zinc-300 leading-relaxed">
                This room previously displayed tokenomics, circulating supply, a quoted price, treasury figures, and a private-sale contact prompt.
                Those figures are not verified. Financial features remain disabled until an independent security review.
              </p>
              <Link href="/investor-portal">
                <Button className="gap-2">
                  Open the public project briefing <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

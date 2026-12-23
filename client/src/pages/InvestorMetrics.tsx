import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowRight } from "lucide-react";

export default function InvestorMetrics() {
  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-4xl font-bold">Project metrics unavailable</h1>
        <Card className="bg-amber-500/10 border-amber-500/30 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
            <div className="space-y-3">
              <p className="font-semibold">Fabricated growth, valuation, and token figures are disabled</p>
              <p className="text-sm text-gray-300 leading-relaxed">
                This page previously showed invented DAU, retention, token velocity, valuation, market cap, burn, runway, and quarterly revenue.
                No verified operating metrics or investment offer are published here.
              </p>
              <Link href="/investor-portal">
                <Button>
                  Open the public project briefing <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

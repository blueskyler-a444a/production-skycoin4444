import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, AlertTriangle, ArrowRight } from "lucide-react";

export default function SelfHealingInfra() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/platform-status" icon={Shield} title="Infrastructure Operations" subtitle="Automated recovery and scaling are not configured" badge="Not connected" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No self-healing actions are running</h2>
            <p className="text-sm text-muted-foreground">This interface does not currently control production servers, autoscaling, restarts, or recovery workflows. Historical sample anomalies, service health percentages, and uptime figures are illustrative and have been removed from the live status view.</p>
          </div>
        </div>
        <div className="rounded-xl bg-background/70 border border-border/60 p-4 mt-6">
          <div className="font-medium">Required before enabling automation</div>
          <ul className="text-sm text-muted-foreground mt-2 list-disc pl-5 space-y-1">
            <li>Authenticated cloud-provider integration with least-privilege permissions.</li>
            <li>Verified health probes, alert thresholds, and human approval for destructive actions.</li>
            <li>Rollback plans, audit logs, incident ownership, and recovery drills.</li>
            <li>Cost limits and a manual kill switch.</li>
          </ul>
        </div>
        <div className="mt-6"><Link href="/platform-status"><Button>View platform status <ArrowRight className="w-4 h-4 ml-2" /></Button></Link></div>
      </Card>
    </div>
  );
}

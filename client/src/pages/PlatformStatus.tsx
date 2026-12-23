import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Activity, ShieldAlert } from "lucide-react";

export default function PlatformStatus() {
  return (
    <div className="container max-w-4xl overflow-x-hidden py-8 sm:py-10">
      <PageHeader backHref="/" icon={Activity} title="Platform Status" subtitle="Service monitoring is not yet connected" badge="Unverified" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No uptime or incident history is published</h2>
            <p className="text-sm text-muted-foreground">This build has not connected a verified external monitoring provider. Service health, latency, uptime percentages, and incident history are not available. Historical sample values have been removed rather than presented as live operational data.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          {["API and application server", "Database and cache", "Authentication and sessions", "AI provider and background jobs"].map((name) => (
            <div key={name} className="rounded-xl border border-border/60 bg-background/70 p-4 flex items-center justify-between gap-3">
              <span className="text-sm">{name}</span><span className="text-xs text-amber-300">Not monitored</span>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Process probes for this host are on <Link href="/system-status" className="text-cyan-300 underline">System status</Link>. Those figures are local process health, not an independent uptime certification.
        </p>
      </Card>
    </div>
  );
}

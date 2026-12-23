import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Activity, ShieldAlert } from "lucide-react";

export default function ServerHealth() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/dashboard" icon={Activity} title="Server Health" subtitle="Health checks and monitoring integrations are not configured" badge="Unverified" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No healthy/degraded state is being asserted</h2>
            <p className="text-sm text-muted-foreground">The app does not yet run verified checks for every production dependency. Uptime, latency, incident records, and service states remain unavailable until real probes and monitoring are connected.</p>
          </div>
        </div>
        <ul className="mt-6 space-y-2 text-sm text-muted-foreground list-disc pl-5">
          <li>Configure database, Redis, object storage, and AI-provider health probes.</li>
          <li>Publish uptime only from an external monitor with a documented measurement window.</li>
          <li>Connect error tracking, alert routing, and incident ownership.</li>
          <li>Test backup restoration and recovery time before launch.</li>
        </ul>
      </Card>
    </div>
  );
}

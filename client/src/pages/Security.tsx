import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldAlert, Lock, Key, FileText, ArrowRight } from "lucide-react";

export default function Security() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/dashboard" icon={Lock} title="Security & Trust" subtitle="Security status · independent verification not yet complete" badge="Review required" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No certification or security audit is claimed</h2>
            <p className="text-sm text-muted-foreground">This project has not established SOC 2 certification, an independent penetration-test result, a verified uptime record, an active bug-bounty fund, or comprehensive end-to-end encryption across all features. Historical security badges and sample metrics are not evidence of current protection.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <Key className="w-5 h-5 text-primary mb-2" />
            <div className="font-medium">PGP identity</div>
            <p className="text-xs text-muted-foreground mt-1">Signed-challenge login is implemented. New PGP registration stays off unless ENABLE_PGP_REGISTRATION=true. Production defaults keep enrollment disabled pending independent review. Open /login to sign a challenge in the browser.</p>
          </div>
          <div className="rounded-xl bg-background/70 border border-border/60 p-4">
            <FileText className="w-5 h-5 text-primary mb-2" />
            <div className="font-medium">Responsible disclosure</div>
            <p className="text-xs text-muted-foreground mt-1">A public vulnerability reward program is not currently funded or active. Do not test systems without written authorization.</p>
          </div>
        </div>
        <div className="mt-6">
          <h3 className="font-semibold mb-2">Before launch</h3>
          <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
            <li>Independent application and infrastructure security review.</li>
            <li>Role-based access, session management, rate limits, and audit-log validation.</li>
            <li>Backup restoration, incident response, and credential rotation drills.</li>
            <li>Privacy, retention, reporting, blocking, and moderation review.</li>
          </ul>
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/investor-portal"><Button>Review launch milestones <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
          <Link href="/"><Button variant="outline">Back to product</Button></Link>
        </div>
      </Card>
    </div>
  );
}

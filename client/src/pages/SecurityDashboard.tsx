import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldAlert, ArrowRight } from "lucide-react";

export default function SecurityDashboard() {
  return (
    <div className="container max-w-4xl py-10">
      <PageHeader backHref="/security" icon={ShieldAlert} title="Security Dashboard" subtitle="Security metrics are not yet independently verified" badge="Review required" />
      <Card className="p-6 md:p-8 mt-6 border-amber-500/30 bg-amber-500/5">
        <h2 className="font-semibold mb-2">No security score or certification is published</h2>
        <p className="text-sm text-muted-foreground">Historical sample security scores, SSL grades, WAF status, two-factor coverage, threat counts, and uptime values are not current audit evidence. Connect real monitoring and complete an independent assessment before displaying a security score.</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          {["Authentication and session controls", "Application and API security", "Infrastructure and dependency monitoring", "Incident response and recovery"].map((item) => (
            <div key={item} className="rounded-xl border border-border/60 bg-background/70 p-4 flex items-center justify-between gap-3">
              <span className="text-sm">{item}</span><span className="text-xs text-amber-300">Review required</span>
            </div>
          ))}
        </div>
        <div className="mt-6"><Link href="/investor-portal"><Button>View launch requirements <ArrowRight className="w-4 h-4 ml-2" /></Button></Link></div>
      </Card>
    </div>
  );
}

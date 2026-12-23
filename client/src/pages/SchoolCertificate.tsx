import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Award, ChevronRight } from "lucide-react";

export default function SchoolCertificate() {
  const params = useParams<{ id: string }>();

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border/50 bg-card/30 px-4 py-3">
        <div className="container flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/school"><span className="cursor-pointer hover:text-foreground">Sky School</span></Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground">Certificate</span>
        </div>
      </div>

      <div className="container mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-border/50 bg-card/30 p-8 text-center">
          <Award className="mx-auto mb-4 h-10 w-10 text-yellow-400" />
          <h1 className="mb-3 text-2xl font-semibold">Certificates are not issued</h1>
          <p className="mb-2 text-sm text-muted-foreground">
            Sky School currently publishes course outlines only. Recorded lessons, assessments, and certificates are not available.
          </p>
          <p className="mb-6 text-xs text-muted-foreground">
            Requested certificate id: {params.id || "unknown"}. No shareable credential exists for this build.
          </p>
          <Link href="/school">
            <Button>Back to Sky School</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

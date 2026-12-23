import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ShieldCheck, ShieldX, RefreshCw, FileCheck2, ExternalLink } from "lucide-react";

export default function CharityReviewQueue() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Record<number, string>>({});
  const { data: queue = [], isLoading, refetch } = trpc.charity.reviewQueue.useQuery(
    { limit: 50 }, { enabled: user?.role === "admin", refetchInterval: 30000 }
  );
  const review = trpc.charity.reviewCampaign.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success("Review saved. Campaign visibility updated according to the decision.");
        refetch();
      } else toast.error(result.message || "Review could not be saved.");
    },
    onError: () => toast.error("Review failed. Refresh the queue and try again."),
  });

  if (!user || user.role !== "admin") {
    return <div className="min-h-screen flex items-center justify-center p-6"><Card className="max-w-md"><CardContent className="p-8 text-center"><ShieldX className="w-10 h-10 mx-auto mb-3 text-red-500" /><h1 className="font-bold text-lg">Admin access required</h1><p className="text-sm text-muted-foreground mt-2">Only authorized administrators can review charity applications.</p></CardContent></Card></div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <PageHeader title="Charity application review" subtitle="Check organization identity and evidence before approving public campaign visibility." backHref="/admin" icon={FileCheck2} actions={<Button variant="outline" onClick={() => refetch()} className="gap-2"><RefreshCw className="w-4 h-4" /> Refresh</Button>} />
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground">Approval only controls campaign publication. It does not verify tax-deductible status, certify a nonprofit, or enable donation processing.</div>
        {isLoading ? <p className="text-muted-foreground">Loading applications…</p> : queue.length === 0 ? <Card><CardContent className="p-8 text-center"><ShieldCheck className="w-10 h-10 mx-auto mb-3 text-emerald-500" /><h2 className="font-semibold">No applications awaiting review</h2><p className="text-sm text-muted-foreground mt-1">New submissions will appear here.</p></CardContent></Card> : queue.map((campaign: any) => (
          <Card key={campaign.id}>
            <CardHeader className="pb-3"><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle className="text-lg">{campaign.title}</CardTitle><Badge variant="outline">Pending review</Badge></div><p className="text-sm text-muted-foreground">Submitted {new Date(campaign.createdAt).toLocaleString()} · Campaign #{campaign.id}</p></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm whitespace-pre-wrap">{campaign.description}</p>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Organization</span><p className="font-medium">{campaign.organizationName || "Not supplied"}</p></div>
                <div><span className="text-muted-foreground">Country</span><p className="font-medium">{campaign.organizationCountry || "Not supplied"}</p></div>
                <div><span className="text-muted-foreground">Registration number</span><p className="font-medium">{campaign.organizationRegistrationNumber || "Not supplied"}</p></div>
                <div><span className="text-muted-foreground">Goal (display only)</span><p className="font-medium">{campaign.goalAmount} {campaign.currency}</p></div>
              </div>
              <div className="flex flex-wrap gap-3 text-sm">
                {campaign.organizationWebsite && <a className="underline text-primary inline-flex items-center gap-1" href={campaign.organizationWebsite} target="_blank" rel="noreferrer">Organization website <ExternalLink className="w-3 h-3" /></a>}
                {campaign.evidenceUrl && <a className="underline text-primary inline-flex items-center gap-1" href={campaign.evidenceUrl} target="_blank" rel="noreferrer">Evidence document <ExternalLink className="w-3 h-3" /></a>}
                {!campaign.organizationWebsite && !campaign.evidenceUrl && <span className="text-amber-500">No external evidence link supplied</span>}
              </div>
              <div className="space-y-2"><label className="text-sm font-medium" htmlFor={`review-notes-${campaign.id}`}>Required review notes (minimum 10 characters)</label><Textarea id={`review-notes-${campaign.id}`} value={notes[campaign.id] || ""} onChange={event => setNotes(current => ({ ...current, [campaign.id]: event.target.value }))} placeholder="Record what was checked, evidence reviewed, and the reason for your decision." rows={3} maxLength={4000} /></div>
              <div className="flex flex-wrap gap-2"><Button disabled={review.isPending || (notes[campaign.id] || "").trim().length < 10} onClick={() => review.mutate({ campaignId: campaign.id, decision: "approved", notes: notes[campaign.id].trim() })} className="gap-2"><ShieldCheck className="w-4 h-4" /> Approve & publish</Button><Button variant="destructive" disabled={review.isPending || (notes[campaign.id] || "").trim().length < 10} onClick={() => review.mutate({ campaignId: campaign.id, decision: "rejected", notes: notes[campaign.id].trim() })} className="gap-2"><ShieldX className="w-4 h-4" /> Reject</Button></div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

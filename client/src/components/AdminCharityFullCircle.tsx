import { useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AdminCharityFullCircle() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const match = trpc.charityFullCircle.matchHour.useQuery(undefined, { enabled: isAdmin });
  const utils = trpc.useUtils();
  const setMatch = trpc.charityFullCircle.adminSetMatchHour.useMutation({
    onSuccess: () => {
      toast.success("Match Hour updated");
      void utils.charityFullCircle.matchHour.invalidate();
      void utils.charityFullCircle.meter.invalidate();
    },
  });
  const addReceipt = trpc.charityFullCircle.adminAddReceipt.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Company receipt published");
        void utils.charityFullCircle.impact.invalidate();
      }
    },
  });
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [amountNote, setAmountNote] = useState("");
  const [photoUrl, setPhotoUrl] = useState("https://");
  if (!isAdmin) return null;

  return (
    <section className="cyber-card space-y-3 p-5" data-testid="admin-charity-full-circle">
      <h2 className="font-mono text-sm text-[#00ff9d]">Charity Match Hour and company receipts</h2>
      <p className="text-xs text-zinc-400">Match Hour doubles Impact Points. Receipts are admin-entered company gifts with HTTPS photos. Impact Points are not tax-deductible.</p>
      <p className="font-mono text-xs text-zinc-300">Match Hour: {match.data?.live ? "live 2x" : "off"}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setMatch.mutate({ enabled: true, durationMinutes: 60 })}>Start 2x Match Hour</Button>
        <Button size="sm" variant="outline" onClick={() => setMatch.mutate({ enabled: false, durationMinutes: 60 })}>End Match Hour</Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Receipt title" className="bg-black/50" />
        <Input value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="Where the gift went" className="bg-black/50" />
        <Input value={amountNote} onChange={(event) => setAmountNote(event.target.value)} placeholder="Amount note" className="bg-black/50" />
        <Input value={photoUrl} onChange={(event) => setPhotoUrl(event.target.value)} placeholder="https:// photo URL" className="bg-black/50" />
      </div>
      <Button
        size="sm"
        onClick={() => addReceipt.mutate({ title, destination, amountNote, photoUrl })}
      >
        Publish receipt
      </Button>
    </section>
  );
}

import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AntiPhishingPrompt() {
  const { isAuthenticated } = useAuth();
  const phrase = trpc.trust.phrase.useQuery(undefined, { enabled: isAuthenticated });
  const [value, setValue] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const save = trpc.trust.setPhrase.useMutation({
    onSuccess: () => phrase.refetch(),
  });

  if (!isAuthenticated || dismissed || phrase.isLoading || phrase.data?.phrase) return null;

  return (
    <div className="mx-auto mb-4 w-full max-w-3xl rounded-2xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 p-4 text-left" data-testid="anti-phishing-prompt">
      <p className="font-mono text-[10px] tracking-[0.2em] text-[#f59e0b]">SET YOUR ANTI-PHISHING PHRASE</p>
      <p className="mt-1 text-sm text-zinc-200">New PGP sessions should save a private phrase. The real site shows it on the login challenge card.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Input value={value} onChange={(event) => setValue(event.target.value)} placeholder="amber circuit lantern" className="max-w-xs bg-black/40" />
        <Button size="sm" disabled={value.trim().length < 3 || save.isPending} onClick={() => save.mutate({ phrase: value.trim() })}>Save phrase</Button>
        <Button size="sm" variant="outline" onClick={() => setDismissed(true)}>Later</Button>
        <Link href="/settings" className="self-center text-xs text-[#00ff9d] underline">Open settings</Link>
      </div>
    </div>
  );
}

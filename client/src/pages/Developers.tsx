import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Developers() {
  const { user } = useAuth();
  const [name, setName] = useState("Local script");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const keys = trpc.sprint105.developerKeys.useQuery(undefined, { enabled: Boolean(user) });
  const usage = trpc.sprint105.developerUsage.useQuery(undefined, { enabled: Boolean(user) });
  const create = trpc.sprint105.developerCreateKey.useMutation({
    onSuccess: (result) => {
      setCreatedKey(result.key);
      keys.refetch();
    },
  });
  const revoke = trpc.sprint105.developerRevokeKey.useMutation({ onSuccess: () => keys.refetch() });

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white" data-testid="developers-page">
      <div className="mx-auto max-w-2xl space-y-4">
        <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">DEVELOPERS</p>
        <h1 className="text-3xl font-black">Read-only API keys</h1>
        <p className="text-sm text-white/60">Keys are stored as SHA-256 hashes. The raw key is shown once. Rate limit: 60 requests per minute.</p>
        <Link href="/developers/docs" className="text-sm text-cyan-300 underline">OpenAPI docs</Link>
        {!user && <p className="text-sm">Sign in to create a developer key.</p>}
        {user && (
          <>
            <div className="flex gap-2">
              <Input value={name} onChange={(event) => setName(event.target.value)} className="bg-black/40" />
              <Button onClick={() => create.mutate({ name })}>Create key</Button>
            </div>
            {createdKey && <p className="break-all rounded-xl border border-amber-400/30 p-3 font-mono text-xs">Copy now: {createdKey}</p>}
            <ul className="space-y-2 text-sm">
              {(keys.data ?? []).map((key) => (
                <li key={key.id} className="flex items-center justify-between rounded-xl border border-white/10 p-3">
                  <span>{key.name} · {key.prefix}… {key.revoked ? "(revoked)" : ""}</span>
                  {!key.revoked && <Button size="sm" variant="outline" onClick={() => revoke.mutate({ id: key.id })}>Revoke</Button>}
                </li>
              ))}
            </ul>
            <p className="text-xs text-white/50">Usage: {usage.data?.requestCount ?? 0} recorded requests.</p>
          </>
        )}
      </div>
    </div>
  );
}

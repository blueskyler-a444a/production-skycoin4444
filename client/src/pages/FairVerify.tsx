import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function queryValue(name: string, fallback = "") {
  if (typeof window === "undefined") return fallback;
  return new URLSearchParams(window.location.search).get(name) || fallback;
}

export default function FairVerify() {
  const [serverSeed, setServerSeed] = useState(() => queryValue("serverSeed"));
  const [serverSeedHash, setServerSeedHash] = useState(() => queryValue("serverSeedHash"));
  const [clientSeed, setClientSeed] = useState(() => queryValue("clientSeed", "guest-blackjack"));
  const [nonce, setNonce] = useState(() => queryValue("nonce", "1"));
  const verify = trpc.guestPlay.verify.useQuery(
    { serverSeed, serverSeedHash, clientSeed, nonce: Number(nonce) || 1 },
    { enabled: false },
  );

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="container mx-auto max-w-2xl space-y-4 px-4 py-8 pb-28">
        <p className="font-mono text-[10px] tracking-[0.28em] text-cyan-300">PROVABLY FAIR</p>
        <h1 className="text-3xl font-black">Verify a guest round</h1>
        <p className="text-sm text-white/55">Paste the revealed server seed and the committed hash. Matching hashes prove the shoe or roll was locked before play. Demo chips have zero cash value.</p>
        <div className="space-y-3 rounded-2xl border border-white/10 p-4">
          <Input value={serverSeed} onChange={(event) => setServerSeed(event.target.value)} placeholder="Server seed" />
          <Input value={serverSeedHash} onChange={(event) => setServerSeedHash(event.target.value)} placeholder="Server seed hash" />
          <Input value={clientSeed} onChange={(event) => setClientSeed(event.target.value)} placeholder="Client seed" />
          <Input value={nonce} onChange={(event) => setNonce(event.target.value)} placeholder="Nonce" />
          <Button className="h-11 w-full" onClick={() => verify.refetch()}>Verify hash</Button>
          {verify.isFetching ? <p className="text-sm text-white/45">Checking seeds…</p> : null}
          {verify.isError ? <p className="text-sm text-amber-200">Verification could not run. Check the seed fields.</p> : null}
          {verify.data ? (
            <div className="rounded-xl border border-white/10 p-3 font-mono text-xs">
              <p>{verify.data.hashMatches ? "Hash matches." : "Hash mismatch."}</p>
              <p className="mt-1 break-all">Digest {verify.data.digest}</p>
              <p>Roll {verify.data.roll}</p>
            </div>
          ) : (
            <p className="text-xs text-white/40">No verification yet. Enter a revealed seed to check it.</p>
          )}
        </div>
      </div>
    </div>
  );
}

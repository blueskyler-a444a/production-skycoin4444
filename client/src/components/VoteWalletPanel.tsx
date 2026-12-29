import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LinkableChain } from "@shared/wallets";

declare global {
  interface Window {
    ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
    solana?: {
      publicKey?: { toString: () => string };
      connect: () => Promise<{ publicKey: { toString: () => string } }>;
      signMessage: (message: Uint8Array, display?: string) => Promise<{ signature: Uint8Array }>;
    };
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

export function VoteWalletPanel() {
  const utils = trpc.useUtils();
  const wallets = trpc.wallets.list.useQuery();
  const start = trpc.wallets.startLink.useMutation();
  const complete = trpc.wallets.completeLink.useMutation({
    onSuccess: () => {
      void utils.wallets.list.invalidate();
      void utils.communityVote.hub.invalidate();
    },
  });
  const unlink = trpc.wallets.unlink.useMutation({
    onSuccess: () => {
      void utils.wallets.list.invalidate();
      void utils.communityVote.hub.invalidate();
    },
  });
  const [dogeAddress, setDogeAddress] = useState("");
  const [dogeSignature, setDogeSignature] = useState("");
  const [challenge, setChallenge] = useState<{ id: string; message: string; chain: LinkableChain; method: string; challengeAmount: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function linkEvm() {
    setError(null);
    try {
      if (!window.ethereum) throw new Error("No EVM wallet found in this browser.");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" }) as string[];
      const address = accounts[0];
      if (!address) throw new Error("No EVM account selected.");
      const issued = await start.mutateAsync({ chain: "evm", address });
      const signature = await window.ethereum.request({
        method: "personal_sign",
        params: [issued.message, address],
      }) as string;
      await complete.mutateAsync({ challengeId: issued.id, signature });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not link EVM wallet.");
    }
  }

  async function linkSolana() {
    setError(null);
    try {
      if (!window.solana) throw new Error("No Solana wallet found in this browser.");
      const connected = await window.solana.connect();
      const address = connected.publicKey.toString();
      const issued = await start.mutateAsync({ chain: "solana", address });
      const signed = await window.solana.signMessage(new TextEncoder().encode(issued.message), "utf8");
      await complete.mutateAsync({ challengeId: issued.id, signature: bytesToBase64(signed.signature) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not link Solana wallet.");
    }
  }

  async function startDoge(method: "signature" | "self-transfer") {
    setError(null);
    try {
      const issued = await start.mutateAsync({ chain: "doge", address: dogeAddress, method });
      setChallenge({
        id: issued.id,
        message: issued.message,
        chain: "doge",
        method: issued.method,
        challengeAmount: issued.challengeAmount,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start Dogecoin link.");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-black/40 p-4" data-testid="vote-wallet-panel">
      <h2 className="font-mono text-sm text-[#00ff9d]">Linked wallets</h2>
      <p className="mt-1 text-xs text-white/50">
        Linking proves ownership with a signed message. Dogecoin can fall back to a small self-transfer challenge if signing is unavailable.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void linkEvm()}>Link SKY444T wallet</Button>
        <Button size="sm" variant="outline" onClick={() => void linkSolana()}>Link TRUMP wallet</Button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <Input value={dogeAddress} onChange={(event) => setDogeAddress(event.target.value)} placeholder="Dogecoin address" className="bg-black/50" />
        <Button size="sm" variant="outline" onClick={() => void startDoge("signature")}>Sign DOGE message</Button>
        <Button size="sm" variant="outline" onClick={() => void startDoge("self-transfer")}>DOGE self-transfer</Button>
      </div>
      {challenge ? (
        <div className="mt-3 space-y-2 rounded-xl border border-white/10 p-3 text-xs">
          <p className="whitespace-pre-wrap text-white/70">{challenge.message}</p>
          {challenge.method === "signature" ? (
            <>
              <Input value={dogeSignature} onChange={(event) => setDogeSignature(event.target.value)} placeholder="Paste Dogecoin signmessage signature" className="bg-black/50" />
              <Button size="sm" onClick={() => complete.mutate({ challengeId: challenge.id, signature: dogeSignature })}>Verify DOGE signature</Button>
            </>
          ) : (
            <Button size="sm" onClick={() => complete.mutate({ challengeId: challenge.id })}>Check self-transfer</Button>
          )}
        </div>
      ) : null}
      <ul className="mt-3 space-y-1 text-sm text-white/70">
        {(wallets.data ?? []).map((wallet) => (
          <li key={`${wallet.chain}-${wallet.address}`} className="flex items-center justify-between gap-2">
            <span>{wallet.chain}: {wallet.address}</span>
            <Button size="sm" variant="outline" onClick={() => unlink.mutate({ chain: wallet.chain })}>Unlink</Button>
          </li>
        ))}
      </ul>
      {error ? <p className="mt-2 text-sm text-amber-200">{error}</p> : null}
      {complete.error ? <p className="mt-2 text-sm text-amber-200">{complete.error.message}</p> : null}
    </section>
  );
}

import { useState } from "react";
import * as openpgp from "openpgp";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getLoginUrl } from "@/const";

const LOCAL_PRIVATE_KEY = "skycoin4444.pgp.localPrivateKey";

export default function DeadDrop() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const inbox = trpc.trust.inbox.useQuery(undefined, { enabled: isAuthenticated });
  const lookup = trpc.useUtils();
  const sendDrop = trpc.trust.sendDrop.useMutation({ onSuccess: () => utils.trust.inbox.invalidate() });
  const readDrop = trpc.trust.readDrop.useMutation({ onSuccess: () => utils.trust.inbox.invalidate() });
  const [recipient, setRecipient] = useState("");
  const [plaintext, setPlaintext] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState("3600");
  const [burnAfterReading, setBurnAfterReading] = useState(true);
  const [status, setStatus] = useState("");
  const [opened, setOpened] = useState("");

  if (!isAuthenticated) {
    return (
      <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-16 text-center">
        <p className="mb-4 text-zinc-300">Sign in with PGP to use the encrypted dead-drop inbox.</p>
        <a href={getLoginUrl()}><Button>PGP login</Button></a>
      </div>
    );
  }

  const send = async () => {
    setStatus("");
    try {
      const found = await lookup.trust.lookupRecipient.fetch({ query: recipient });
      const encrypted = await openpgp.encrypt({
        message: await openpgp.createMessage({ text: plaintext }),
        encryptionKeys: await openpgp.readKey({ armoredKey: found.publicKey }),
        format: "armored",
      });
      await sendDrop.mutateAsync({
        recipient,
        ciphertext: String(encrypted),
        ttlSeconds: Number(ttlSeconds) || 3600,
        burnAfterReading,
      });
      setPlaintext("");
      setStatus("Ciphertext stored. The server never received the plaintext.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send the dead-drop.");
    }
  };

  const open = async (id: number) => {
    setOpened("");
    try {
      const drop = await readDrop.mutateAsync({ id });
      const privateKeyArmored = localStorage.getItem(LOCAL_PRIVATE_KEY) || "";
      if (!privateKeyArmored.includes("BEGIN PGP PRIVATE KEY BLOCK")) {
        setOpened(drop.ciphertext || "Burned after reading. Import your private key in this browser to decrypt future drops.");
        return;
      }
      const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
      const message = await openpgp.readMessage({ armoredMessage: drop.ciphertext });
      const { data } = await openpgp.decrypt({ message, decryptionKeys: privateKey, format: "utf8" });
      setOpened(String(data));
    } catch (error) {
      setOpened(error instanceof Error ? error.message : "Could not open that drop.");
    }
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-10 text-[var(--noir-fg,#e8fff4)]">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">ENCRYPTED DEAD-DROP</p>
        <h1 className="font-mono text-3xl font-bold">PGP inbox</h1>
        <p className="text-sm text-zinc-300">
          Messages are encrypted in this browser to the recipient&apos;s registered public key. Optional TTL and burn-after-reading are enforced by the server on ciphertext only.
        </p>
        <section className="cyber-card space-y-3 p-5">
          <Input value={recipient} onChange={event => setRecipient(event.target.value)} placeholder="@handle or fingerprint" className="bg-black/50 font-mono" />
          <Textarea value={plaintext} onChange={event => setPlaintext(event.target.value)} rows={5} placeholder="Plaintext stays in this browser until it is encrypted." className="bg-black/50" />
          <div className="flex flex-wrap gap-3">
            <Input value={ttlSeconds} onChange={event => setTtlSeconds(event.target.value)} className="w-40 bg-black/50 font-mono" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={burnAfterReading} onChange={event => setBurnAfterReading(event.target.checked)} />
              Burn after reading
            </label>
          </div>
          <Button type="button" onClick={() => { void send(); }} disabled={!recipient || !plaintext}>Encrypt and drop</Button>
          {status && <p className="text-sm text-[#f59e0b]">{status}</p>}
        </section>
        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Inbox</h2>
          {(inbox.data ?? []).map(item => (
            <div key={item.id} className="flex items-center justify-between border border-white/10 p-3 text-sm">
              <span>{item.inbox ? "Incoming" : "Sent"} #{item.id} · {item.burnAfterReading ? "burn after reading" : "keep until TTL"}</span>
              {item.inbox && <Button size="sm" variant="outline" onClick={() => { void open(item.id); }}>Open</Button>}
            </div>
          ))}
          {opened && <pre className="whitespace-pre-wrap border border-[#00ff9d]/20 bg-black/50 p-3 text-sm">{opened}</pre>}
        </section>
        <Link href="/modlog" className="text-sm text-[#00ff9d] underline">Public moderation log</Link>
      </div>
    </div>
  );
}

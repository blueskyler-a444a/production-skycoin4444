import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type AccountState = {
  email: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  hasPgp: boolean;
  loginMethod: string | null;
};

async function postJson(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Request failed.");
  return data;
}

export function AccountLinkingPanel() {
  const [account, setAccount] = useState<AccountState | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [encryptedMessage, setEncryptedMessage] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const refresh = () => {
    fetch("/api/auth/email/account", { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then(setAccount)
      .catch(() => setAccount(null));
  };

  useEffect(() => {
    refresh();
  }, []);

  const linkEmail = async () => {
    setError("");
    setMessage("");
    try {
      await postJson("/api/auth/email/link", { email, password });
      setMessage("Email added to this account.");
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add email.");
    }
  };

  const startPgpLink = async () => {
    setError("");
    setMessage("");
    try {
      const issued = await postJson("/api/auth/email/pgp/challenge", { publicKey });
      setChallengeId(issued.challengeId);
      setEncryptedMessage(issued.encryptedMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start PGP linking.");
    }
  };

  const finishPgpLink = async () => {
    setError("");
    setMessage("");
    try {
      await postJson("/api/auth/email/pgp/verify", { challengeId, code });
      setMessage("PGP key linked. Admin access still requires a matching admin fingerprint.");
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not link that PGP key.");
    }
  };

  if (!account) return null;

  return (
    <Card className="bg-card/50 border-border">
      <CardHeader>
        <CardTitle>Email and PGP linking</CardTitle>
        <CardDescription>PGP users can add email. Email users can add a PGP key later. Admin access stays PGP-only.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Current email: {account.email || "none"} {account.emailVerified ? "(verified)" : account.email ? "(unverified)" : ""}
          {" · "}
          PGP key: {account.hasPgp ? "linked" : "not linked"}
        </p>
        {!account.hasPassword && (
          <div className="space-y-2">
            <Label>Add email login</Label>
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="New password" />
            <Button type="button" onClick={() => { void linkEmail(); }}>Save email and password</Button>
          </div>
        )}
        {!account.hasPgp && (
          <div className="space-y-2">
            <Label>Add a PGP key</Label>
            <Textarea value={publicKey} onChange={(event) => setPublicKey(event.target.value)} rows={5} className="font-mono text-xs" placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----" />
            <Button type="button" variant="outline" onClick={() => { void startPgpLink(); }} disabled={!publicKey}>Issue Decrypt-a-Code challenge</Button>
            {encryptedMessage && (
              <>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all border p-2 font-mono text-[11px]">{encryptedMessage}</pre>
                <Input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="SKY-XXXX-XXXX" />
                <Button type="button" onClick={() => { void finishPgpLink(); }}>Verify code and link key</Button>
              </>
            )}
          </div>
        )}
        {message && <p className="text-sm text-emerald-400">{message}</p>}
        {error && <p className="text-sm text-amber-400">{error}</p>}
      </CardContent>
    </Card>
  );
}

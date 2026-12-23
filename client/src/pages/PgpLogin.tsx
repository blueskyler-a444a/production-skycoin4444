import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import * as openpgp from "openpgp";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { KeyRound, ShieldCheck } from "lucide-react";

type PgpStatus = {
  registrationEnabled: boolean;
  loginAvailable: boolean;
};

async function postJson(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.error === "string" ? data.error : "Request failed.");
  }
  return data;
}

async function fingerprintFromPublicKey(armored: string) {
  const key = await openpgp.readKey({ armoredKey: armored });
  return key.getFingerprint().toUpperCase();
}

async function signChallenge(privateKeyArmored: string, passphrase: string, challenge: string) {
  if (!privateKeyArmored.includes("BEGIN PGP PRIVATE KEY BLOCK")) {
    throw new Error("Paste an armored private key. It stays in this browser and is never uploaded.");
  }
  const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
  const signingKey = privateKey.isDecrypted()
    ? privateKey
    : await openpgp.decryptKey({ privateKey, passphrase });
  return openpgp.sign({
    message: await openpgp.createMessage({ text: challenge }),
    signingKeys: signingKey,
    detached: true,
  });
}

function downloadText(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function PgpLogin() {
  const [status, setStatus] = useState<PgpStatus | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [fingerprint, setFingerprint] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/pgp/status")
      .then(response => response.json())
      .then(setStatus)
      .catch(() => setStatus({ registrationEnabled: false, loginAvailable: true }));
  }, []);

  const registrationEnabled = Boolean(status?.registrationEnabled);
  const canRegister = registrationEnabled && mode === "register";

  const helper = useMemo(() => {
    if (!status) return "Checking whether PGP enrollment is enabled on this host.";
    if (registrationEnabled) {
      return "PGP login and registration are enabled on this host. Sign the exact challenge in your browser. The private key never leaves this device.";
    }
    return "PGP login remains available for existing keys. New PGP registration is disabled on this host unless ENABLE_PGP_REGISTRATION=true.";
  }, [registrationEnabled, status]);

  const generateKeypair = async () => {
    setError("");
    setBusy(true);
    try {
      const generated = await openpgp.generateKey({
        type: "ecc",
        curve: "nistP256",
        userIDs: [{ name: username || "skycoin-user" }],
        passphrase: passphrase || undefined,
        format: "armored",
      });
      setPublicKey(generated.publicKey);
      setPrivateKey(generated.privateKey);
      setFingerprint(await fingerprintFromPublicKey(generated.publicKey));
      downloadText("skycoin4444-private-key.asc", generated.privateKey);
      setMessage("A new keypair was generated in this browser. A private-key file download started; keep that file offline. The server never receives it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a keypair.");
    } finally {
      setBusy(false);
    }
  };

  const login = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const fp = fingerprint.trim() || (publicKey ? await fingerprintFromPublicKey(publicKey) : "");
      const challenge = await postJson("/api/auth/pgp/challenge", { fingerprint: fp });
      const signature = await signChallenge(privateKey, passphrase, challenge.challenge);
      const result = await postJson("/api/auth/pgp/verify", {
        challengeId: challenge.challengeId,
        signature,
      });
      setMessage(`Signed in as ${result.username || "PGP user"}. Redirecting…`);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PGP login failed.");
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (!registrationEnabled) {
        throw new Error("PGP registration is disabled on this host.");
      }
      const challenge = await postJson("/api/auth/pgp/register/challenge", { username, publicKey });
      const signature = await signChallenge(privateKey, passphrase, challenge.challenge);
      const result = await postJson("/api/auth/pgp/register", {
        challengeId: challenge.challengeId,
        signature,
      });
      setMessage(`Registered ${result.username || username}. Redirecting…`);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PGP registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-12 text-white">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-sm text-cyan-200">
            <ShieldCheck className="h-4 w-4" /> PGP signed-challenge access
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Sign in with a PGP key</h1>
          <p className="text-slate-300">{helper}</p>
        </div>

        <Card className="border-slate-700 bg-slate-900/80 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <KeyRound className="h-5 w-5 text-cyan-300" />
              {canRegister ? "Register a new PGP identity" : "Log in with an existing PGP identity"}
            </CardTitle>
            <CardDescription className="text-slate-400">
              Use a key you control. Do not paste a private key into chat, email, or support forms.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={mode === "login" ? "default" : "outline"} onClick={() => setMode("login")}>
                Log in
              </Button>
              <Button
                type="button"
                variant={mode === "register" ? "default" : "outline"}
                onClick={() => setMode("register")}
                disabled={!registrationEnabled}
              >
                Register
              </Button>
            </div>

            {mode === "register" && (
              <label className="block space-y-1 text-sm">
                Username
                <Input value={username} onChange={event => setUsername(event.target.value)} placeholder="sky_user" className="bg-slate-950" />
              </label>
            )}

            {mode === "login" && (
              <label className="block space-y-1 text-sm">
                Fingerprint
                <Input value={fingerprint} onChange={event => setFingerprint(event.target.value)} placeholder="40 or 64 character fingerprint" className="bg-slate-950 font-mono" />
              </label>
            )}

            <label className="block space-y-1 text-sm">
              Public key
              <Textarea value={publicKey} onChange={event => setPublicKey(event.target.value)} rows={6} className="bg-slate-950 font-mono text-xs" placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----" />
            </label>
            <label className="block space-y-1 text-sm">
              Private key (stays in this browser)
              <Textarea value={privateKey} onChange={event => setPrivateKey(event.target.value)} rows={6} className="bg-slate-950 font-mono text-xs" placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----" />
            </label>
            <label className="block space-y-1 text-sm">
              Passphrase (optional)
              <Input type="password" value={passphrase} onChange={event => setPassphrase(event.target.value)} className="bg-slate-950" />
            </label>

            {fingerprint && <p className="font-mono text-xs text-cyan-200">Fingerprint: {fingerprint}</p>}
            {message && <p className="text-sm text-emerald-300">{message}</p>}
            {error && <p className="text-sm text-amber-200">{error}</p>}

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={generateKeypair} disabled={busy}>
                Generate keypair locally
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!privateKey}
                onClick={() => downloadText("skycoin4444-private-key.asc", privateKey)}
              >
                Download private key
              </Button>
              {mode === "login" ? (
                <Button type="button" onClick={login} disabled={busy}>
                  {busy ? "Signing…" : "Request challenge and sign in"}
                </Button>
              ) : (
                <Button type="button" onClick={register} disabled={busy || !registrationEnabled}>
                  {busy ? "Signing…" : "Prove key possession and register"}
                </Button>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Losing the private key can permanently lock the account. There is no server-side recovery.
              {" "}
              <Link href="/explore" className="text-cyan-300 underline">Browse public pages</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

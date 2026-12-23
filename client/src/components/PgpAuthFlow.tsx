import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import * as openpgp from "openpgp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Copy, KeyRound, ShieldCheck } from "lucide-react";
import { PgpWalkthrough } from "@/components/PgpWalkthrough";

type PgpStatus = {
  registrationEnabled: boolean;
  loginAvailable: boolean;
};

type Preview = {
  fingerprint: string;
  registered: boolean;
  username: string | null;
  handle: string | null;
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

export function PgpAuthFlow({ initialMode }: { initialMode: "login" | "register" }) {
  const [status, setStatus] = useState<PgpStatus | null>(null);
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [challengeId, setChallengeId] = useState("");
  const [challenge, setChallenge] = useState("");
  const [signedMessage, setSignedMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/auth/pgp/status")
      .then(response => response.json())
      .then(setStatus)
      .catch(() => setStatus({ registrationEnabled: false, loginAvailable: true }));
  }, []);

  useEffect(() => {
    setMode(initialMode);
    setStep(1);
  }, [initialMode]);

  const registrationEnabled = Boolean(status?.registrationEnabled);
  const helper = useMemo(() => {
    if (!status) return "Checking whether PGP enrollment is enabled on this host.";
    if (registrationEnabled) {
      return "Two steps: paste a public key, then sign the short challenge. The private key never leaves this device.";
    }
    return "PGP login remains available for existing keys. New PGP registration is disabled on this host unless ENABLE_PGP_REGISTRATION=true.";
  }, [registrationEnabled, status]);

  const inspectKey = async (armored: string) => {
    if (!armored.includes("BEGIN PGP PUBLIC KEY BLOCK")) {
      setPreview(null);
      return;
    }
    try {
      const fingerprint = await fingerprintFromPublicKey(armored);
      const remote = await postJson("/api/auth/pgp/preview", { publicKey: armored }).catch(() => null);
      setPreview(remote ?? { fingerprint, registered: false, username: null, handle: null });
    } catch {
      setPreview(null);
    }
  };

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
      downloadText("skycoin4444-private-key.asc", generated.privateKey);
      downloadText("skycoin4444-public-key.asc", generated.publicKey);
      await inspectKey(generated.publicKey);
      setMessage("A new test keypair was generated in this browser. Private-key download started. The private key is never uploaded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a keypair.");
    } finally {
      setBusy(false);
    }
  };

  const startChallenge = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (!publicKey.includes("BEGIN PGP PUBLIC KEY BLOCK")) {
        throw new Error("Paste an ASCII-armored PGP public key.");
      }
      if (mode === "register") {
        if (!registrationEnabled) throw new Error("PGP registration is disabled on this host.");
        if (!/^[a-zA-Z0-9_]{3,32}$/.test(username.trim())) {
          throw new Error("Username must be 3-32 letters, numbers, or underscores.");
        }
        const issued = await postJson("/api/auth/pgp/register/challenge", { username: username.trim(), publicKey });
        setChallengeId(issued.challengeId);
        setChallenge(issued.challenge);
      } else {
        const issued = await postJson("/api/auth/pgp/challenge", {
          fingerprint: preview?.fingerprint,
          publicKey,
        });
        setChallengeId(issued.challengeId);
        setChallenge(issued.challenge);
      }
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not issue a challenge.");
    } finally {
      setBusy(false);
    }
  };

  const signLocally = async () => {
    setError("");
    setBusy(true);
    try {
      const signature = await signChallenge(privateKey, passphrase, challenge);
      setSignedMessage(signature);
      setMessage("Challenge signed in this browser. The private key was never uploaded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign the challenge locally.");
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const path = mode === "register" ? "/api/auth/pgp/register" : "/api/auth/pgp/verify";
      const result = await postJson(path, { challengeId, signature: signedMessage, signedMessage });
      setMessage(`${mode === "register" ? "Registered" : "Signed in as"} ${result.username || "PGP user"}. Redirecting…`);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PGP verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const copyChallenge = async () => {
    await navigator.clipboard.writeText(challenge);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <main className="cyber-shell min-h-screen overflow-x-hidden px-4 py-8 text-[var(--noir-fg,#e8fff4)] sm:py-10">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 border border-[#00ff9d]/30 bg-[#00ff9d]/10 px-3 py-1 font-mono text-xs tracking-[0.2em] text-[#00ff9d]">
            <ShieldCheck className="h-4 w-4" /> PGP 2-STEP ACCESS
          </div>
          <h1 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            {mode === "register" ? "Create a PGP account" : "Sign in with a PGP key"}
          </h1>
          <p className="text-sm text-zinc-300">{helper}</p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="cyber-card space-y-4 p-5" data-testid="pgp-auth-card">
          {!status && <div className="h-10 animate-pulse border border-[#00ff9d]/15 bg-black/30" aria-busy="true" aria-label="Checking PGP enrollment status" />}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={mode === "login" ? "default" : "outline"} onClick={() => { setMode("login"); setStep(1); }}>
              Log in
            </Button>
            <Button
              type="button"
              variant={mode === "register" ? "default" : "outline"}
              onClick={() => { setMode("register"); setStep(1); }}
              disabled={!registrationEnabled}
            >
              Sign up
            </Button>
            <span className="ml-auto font-mono text-xs text-[#f59e0b]">STEP {step} / 2</span>
          </div>

          {step === 1 && (
            <div className="space-y-4" data-testid="pgp-step-1">
              {mode === "register" && (
                <label className="block space-y-1 text-sm">
                  Handle
                  <Input
                    data-testid="pgp-username"
                    value={username}
                    onChange={event => setUsername(event.target.value)}
                    placeholder="sky_user"
                    className="bg-black/50 font-mono"
                  />
                </label>
              )}
              <label className="block space-y-1 text-sm">
                ASCII-armored PGP public key
                <Textarea
                  data-testid="pgp-public-key"
                  value={publicKey}
                  onChange={event => {
                    setPublicKey(event.target.value);
                    void inspectKey(event.target.value);
                  }}
                  rows={8}
                  className="bg-black/50 font-mono text-xs"
                  placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={generateKeypair} disabled={busy} data-testid="pgp-generate-key">
                  Generate New Test PGP Keypair in Browser
                </Button>
              </div>
              {preview && (
                <div className="border border-[#00ff9d]/20 bg-black/40 p-3 font-mono text-xs" data-testid="pgp-fingerprint">
                  <div className="text-[#00ff9d]">Fingerprint: {preview.fingerprint}</div>
                  <div className="mt-1 text-zinc-300">
                    Handle preview: {preview.handle || (mode === "register" && username ? `@${username}` : "unregistered key")}
                  </div>
                </div>
              )}
              {mode === "login" && preview && !preview.registered && (
                <p className="text-sm text-[#f59e0b]">This key is not registered yet. Use Sign up if enrollment is enabled.</p>
              )}
              <Button type="button" onClick={startChallenge} disabled={busy || !publicKey} data-testid="pgp-continue">
                {busy ? "Issuing challenge…" : "Continue to challenge"}
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4" data-testid="pgp-step-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs tracking-[0.18em] text-[#00ff9d]">SINGLE-USE CHALLENGE</p>
                <Button type="button" size="sm" variant="outline" onClick={copyChallenge} data-testid="pgp-copy-challenge">
                  <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap border border-[#00ff9d]/20 bg-black/60 p-3 font-mono text-xs text-[#00ff9d]" data-testid="pgp-challenge">
                {challenge}
              </pre>
              {privateKey && (
                <div className="space-y-2 border border-white/10 p-3">
                  <p className="text-xs text-zinc-400">A local test key is loaded in this browser. Sign here, or paste a signature from your own PGP tool.</p>
                  <label className="block space-y-1 text-sm">
                    Passphrase (optional)
                    <Input type="password" value={passphrase} onChange={event => setPassphrase(event.target.value)} className="bg-black/50" />
                  </label>
                  <Button type="button" variant="outline" onClick={signLocally} disabled={busy} data-testid="pgp-sign-local">
                    Sign in this browser
                  </Button>
                </div>
              )}
              {!privateKey && (
                <details className="border border-white/10 p-3 text-sm">
                  <summary className="cursor-pointer font-mono text-xs text-[#f59e0b]">Advanced: sign locally with a private key</summary>
                  <p className="mt-2 text-xs text-zinc-400">The private key stays in this browser and is never uploaded.</p>
                  <Textarea
                    value={privateKey}
                    onChange={event => setPrivateKey(event.target.value)}
                    rows={5}
                    className="mt-2 bg-black/50 font-mono text-xs"
                    placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----"
                  />
                  <Input type="password" value={passphrase} onChange={event => setPassphrase(event.target.value)} placeholder="Passphrase (optional)" className="mt-2 bg-black/50" />
                  <Button type="button" variant="outline" className="mt-2" onClick={signLocally} disabled={busy || !privateKey}>
                    Sign challenge locally
                  </Button>
                </details>
              )}
              <label className="block space-y-1 text-sm">
                Paste signed message or detached signature
                <Textarea
                  data-testid="pgp-signed-message"
                  value={signedMessage}
                  onChange={event => setSignedMessage(event.target.value)}
                  rows={6}
                  className="bg-black/50 font-mono text-xs"
                  placeholder="-----BEGIN PGP SIGNED MESSAGE-----"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button type="button" onClick={finish} disabled={busy || signedMessage.length < 80} data-testid="pgp-submit">
                  {busy ? "Verifying…" : mode === "register" ? "Verify and create account" : "Verify and sign in"}
                </Button>
              </div>
            </div>
          )}

          {message && <p className="text-sm text-[#00ff9d]">{message}</p>}
          {error && <p className="text-sm text-[#f59e0b]">{error}</p>}
          <p className="text-xs text-zinc-400">
            Losing the private key can permanently lock the account. There is no server-side recovery.
            {" "}
            <Link href="/explore" className="text-[#00ff9d] underline">Browse public pages</Link>
            {" · "}
            <Link href={mode === "register" ? "/login" : "/signup"} className="text-[#00ff9d] underline">
              {mode === "register" ? "Already have a key?" : "Need an account?"}
            </Link>
          </p>
          <p className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
            <KeyRound className="h-3.5 w-3.5" /> Private keys are never uploaded.
          </p>
        </section>
          <PgpWalkthrough
            step={step}
            mode={mode}
            challenge={challenge}
            hasLocalKey={Boolean(privateKey)}
            busy={busy}
            onGenerateKey={() => { void generateKeypair(); }}
            onSignLocally={() => { void signLocally(); }}
          />
        </div>
      </div>
    </main>
  );
}

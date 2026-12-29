import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import * as openpgp from "openpgp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Copy, KeyRound, ShieldCheck } from "lucide-react";
import { PgpWalkthrough } from "@/components/PgpWalkthrough";

const LOCAL_PRIVATE_KEY = "skycoin4444.pgp.localPrivateKey";
const LOCAL_PUBLIC_KEY = "skycoin4444.pgp.localPublicKey";

type PgpStatus = {
  registrationEnabled: boolean;
  loginAvailable: boolean;
};

type Preview = {
  fingerprint: string;
  registered: boolean;
  username: string | null;
  handle: string | null;
  antiPhishingPhrase?: string | null;
};

type VerifyMethod = "decrypt" | "browser" | "clearsign";

function referralRefFromUrl() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("ref")
    || window.localStorage.getItem("sky-referral-handle");
}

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

async function decryptArmoredMessage(privateKeyArmored: string, passphrase: string, armoredMessage: string) {
  if (!privateKeyArmored.includes("BEGIN PGP PRIVATE KEY BLOCK")) {
    throw new Error("A local private key is required to decrypt in this browser.");
  }
  const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
  const decryptionKeys = privateKey.isDecrypted()
    ? privateKey
    : await openpgp.decryptKey({ privateKey, passphrase });
  const message = await openpgp.readMessage({ armoredMessage });
  const { data } = await openpgp.decrypt({ message, decryptionKeys, format: "utf8" });
  return String(data);
}

function extractCode(plaintext: string) {
  const match = plaintext.toUpperCase().match(/SKY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}/);
  return match?.[0] ?? "";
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

function persistLocalKey(publicKey: string, privateKey: string) {
  try {
    localStorage.setItem(LOCAL_PUBLIC_KEY, publicKey);
    localStorage.setItem(LOCAL_PRIVATE_KEY, privateKey);
  } catch {
    // Private browsing can block storage; the in-memory key still works for this session.
  }
}

export function PgpAuthFlow({ initialMode, embedded = false }: { initialMode: "login" | "register"; embedded?: boolean }) {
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
  const [encryptedMessage, setEncryptedMessage] = useState("");
  const [decryptCode, setDecryptCode] = useState("");
  const [signedMessage, setSignedMessage] = useState("");
  const [method, setMethod] = useState<VerifyMethod>("decrypt");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [antiPhishingPhrase, setAntiPhishingPhrase] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/pgp/status")
      .then(response => response.json())
      .then(setStatus)
      .catch(() => setStatus({ registrationEnabled: false, loginAvailable: true }));
    try {
      const storedPublic = localStorage.getItem(LOCAL_PUBLIC_KEY) || "";
      const storedPrivate = localStorage.getItem(LOCAL_PRIVATE_KEY) || "";
      if (storedPublic.includes("BEGIN PGP PUBLIC KEY BLOCK")) {
        setPublicKey(storedPublic);
        void inspectKey(storedPublic);
      }
      if (storedPrivate.includes("BEGIN PGP PRIVATE KEY BLOCK")) setPrivateKey(storedPrivate);
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  useEffect(() => {
    setMode(initialMode);
    setStep(1);
  }, [initialMode]);

  const registrationEnabled = Boolean(status?.registrationEnabled);
  const helper = useMemo(() => {
    if (!status) return "Checking whether PGP enrollment is enabled on this host.";
    if (registrationEnabled) {
      return "Decrypt-a-Code is the default: copy the encrypted message, decrypt it in PGPony, then paste the short code. The private key never leaves this device.";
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
      persistLocalKey(generated.publicKey, generated.privateKey);
      downloadText("skycoin4444-private-key.asc", generated.privateKey);
      downloadText("skycoin4444-public-key.asc", generated.publicKey);
      await inspectKey(generated.publicKey);
      setMessage("A new test keypair was generated in this browser and saved locally. Private-key download started. The private key is never uploaded.");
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
      }
      const issued = await postJson("/api/auth/pgp/decrypt/challenge", {
        purpose: mode === "register" ? "register" : "login",
        publicKey,
        username: mode === "register" ? username.trim() : undefined,
        fingerprint: preview?.fingerprint,
      });
      setChallengeId(issued.challengeId);
      setEncryptedMessage(issued.encryptedMessage);
      setAntiPhishingPhrase(issued.antiPhishingPhrase || preview?.antiPhishingPhrase || null);
      setChallenge("");
      setDecryptCode("");
      setSignedMessage("");
      setMethod("decrypt");
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not issue a challenge.");
    } finally {
      setBusy(false);
    }
  };

  const startClearsignChallenge = async () => {
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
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
      setMethod("clearsign");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not issue a clearsign challenge.");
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

  const decryptLocally = async () => {
    setError("");
    setBusy(true);
    try {
      const plaintext = await decryptArmoredMessage(privateKey, passphrase, encryptedMessage);
      const code = extractCode(plaintext);
      if (!code) throw new Error("The decrypted message did not contain a SKY-XXXX-XXXX code.");
      setDecryptCode(code);
      setMessage("Encrypted message decrypted in this browser. Confirm the code, then sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decrypt the challenge locally.");
    } finally {
      setBusy(false);
    }
  };

  const oneTapBrowser = async () => {
    setError("");
    setBusy(true);
    try {
      const plaintext = await decryptArmoredMessage(privateKey, passphrase, encryptedMessage);
      const code = extractCode(plaintext);
      if (!code) throw new Error("The decrypted message did not contain a SKY-XXXX-XXXX code.");
      setDecryptCode(code);
      const result = await postJson("/api/auth/pgp/decrypt/verify", { challengeId, code, ref: referralRefFromUrl() });
      setMessage(`${mode === "register" ? "Registered" : "Signed in as"} ${result.username || "PGP user"}. Redirecting…`);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "1-Tap In-Browser Key failed.");
    } finally {
      setBusy(false);
    }
  };

  const finishDecrypt = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await postJson("/api/auth/pgp/decrypt/verify", { challengeId, code: decryptCode, ref: referralRefFromUrl() });
      setMessage(`${mode === "register" ? "Registered" : "Signed in as"} ${result.username || "PGP user"}. Redirecting…`);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PGP verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const finishClearsign = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const path = mode === "register" ? "/api/auth/pgp/register" : "/api/auth/pgp/verify";
      const result = await postJson(path, { challengeId, signature: signedMessage, signedMessage, ref: referralRefFromUrl() });
      setMessage(`${mode === "register" ? "Registered" : "Signed in as"} ${result.username || "PGP user"}. Redirecting…`);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PGP verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const copyEncrypted = async () => {
    await navigator.clipboard.writeText(encryptedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const copyChallenge = async () => {
    await navigator.clipboard.writeText(challenge);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={embedded ? "overflow-x-hidden text-[var(--noir-fg,#e8fff4)]" : "cyber-shell min-h-screen overflow-x-hidden px-4 py-8 text-[var(--noir-fg,#e8fff4)] sm:py-10"}>
      <div className={embedded ? "w-full space-y-6" : "mx-auto w-full max-w-6xl space-y-6"}>
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 border border-[#00ff9d]/30 bg-[#00ff9d]/10 px-3 py-1 font-mono text-xs tracking-[0.2em] text-[#00ff9d]">
            <ShieldCheck className="h-4 w-4" /> PGP DECRYPT-A-CODE
          </div>
          <h1 className="font-mono text-3xl font-bold tracking-tight sm:text-4xl">
            {mode === "register" ? "Create a PGP account" : "Sign in with a PGP key"}
          </h1>
          <p className="text-sm text-zinc-300">{helper}</p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="cyber-card max-w-full space-y-4 overflow-x-hidden p-4 sm:p-5" data-testid="pgp-auth-card">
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
                  Create Instant Browser PGP Key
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
                {busy ? "Issuing challenge…" : "Continue to Decrypt-a-Code"}
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4" data-testid="pgp-step-2">
              {antiPhishingPhrase && (
                <div className="border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-3" data-testid="pgp-anti-phishing">
                  <p className="font-mono text-[11px] tracking-[0.18em] text-[#f59e0b]">YOUR ANTI-PHISHING PHRASE</p>
                  <p className="mt-1 font-mono text-lg text-[#e8fff4]">{antiPhishingPhrase}</p>
                  <p className="mt-1 text-xs text-zinc-400">If this phrase is wrong or missing, leave this site. It is shown only after your key is recognized.</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant={method === "decrypt" ? "default" : "outline"} onClick={() => setMethod("decrypt")}>
                  Decrypt-a-Code
                </Button>
                <Button type="button" size="sm" variant={method === "browser" ? "default" : "outline"} onClick={() => setMethod("browser")} data-testid="pgp-one-tap-tab">
                  1-Tap In-Browser Key
                </Button>
              </div>

              {method !== "clearsign" && (
                <>
                  <div className="flex flex-col gap-2">
                    <p className="font-mono text-xs tracking-[0.18em] text-[#00ff9d]">ENCRYPTED ONE-TIME CODE</p>
                    <Button type="button" size="lg" className="min-h-12 w-full whitespace-normal px-4 font-mono" variant="outline" onClick={copyEncrypted} data-testid="pgp-copy-encrypted">
                      <Copy className="h-4 w-4 shrink-0" /> {copied ? "Copied" : "1-Tap Copy Encrypted Message"}
                    </Button>
                  </div>
                  <pre className="max-h-56 max-w-full overflow-auto whitespace-pre-wrap break-all border border-[#00ff9d]/20 bg-black/60 p-3 font-mono text-[11px] text-[#00ff9d]" data-testid="pgp-encrypted-message">
                    {encryptedMessage}
                  </pre>
                  {method === "browser" && (
                    <div className="space-y-2 border border-white/10 p-3">
                      <p className="text-xs text-zinc-400">Use a key generated or imported in this browser. The private key stays in local storage and is never uploaded.</p>
                      {!privateKey && (
                        <Textarea
                          value={privateKey}
                          onChange={event => {
                            setPrivateKey(event.target.value);
                            persistLocalKey(publicKey, event.target.value);
                          }}
                          rows={4}
                          className="bg-black/50 font-mono text-xs"
                          placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----"
                        />
                      )}
                      <Input type="password" value={passphrase} onChange={event => setPassphrase(event.target.value)} placeholder="Passphrase (optional)" className="bg-black/50" />
                      <Button type="button" className="min-h-12 w-full whitespace-normal" onClick={oneTapBrowser} disabled={busy || !privateKey} data-testid="pgp-one-tap-decrypt">
                        1-Tap decrypt and {mode === "register" ? "create account" : "sign in"}
                      </Button>
                      <Button type="button" variant="outline" onClick={decryptLocally} disabled={busy || !privateKey}>
                        Decrypt only
                      </Button>
                    </div>
                  )}
                  {method !== "browser" && (
                    <>
                      <label className="block space-y-1 text-sm">
                        Enter Decrypted Code
                        <Input
                          data-testid="pgp-decrypt-code"
                          value={decryptCode}
                          onChange={event => setDecryptCode(event.target.value.toUpperCase())}
                          placeholder="SKY-7K9M-2P4X"
                          className="min-h-12 bg-black/50 font-mono text-lg tracking-[0.2em]"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" onClick={() => setStep(1)}>Back</Button>
                        <Button type="button" onClick={finishDecrypt} disabled={busy || decryptCode.trim().length < 8} data-testid="pgp-submit">
                          {busy ? "Verifying…" : mode === "register" ? "Verify code and create account" : "Verify code and sign in"}
                        </Button>
                      </div>
                    </>
                  )}
                  {method === "browser" && (
                    <Button type="button" variant="outline" onClick={() => setStep(1)}>Back</Button>
                  )}
                </>
              )}

              <details className="border border-white/10 p-3 text-sm" data-testid="pgp-advanced-clearsign">
                <summary className="cursor-pointer font-mono text-xs text-[#f59e0b]">Advanced: Clearsign</summary>
                <p className="mt-2 text-xs text-zinc-400">Desktop power users can still clearsign a plaintext challenge. Mobile users should stay on Decrypt-a-Code.</p>
                {!challenge && (
                  <Button type="button" variant="outline" className="mt-2" onClick={startClearsignChallenge} disabled={busy}>
                    Issue clearsign challenge
                  </Button>
                )}
                {challenge && (
                  <div className="mt-3 space-y-3">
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
                      <Button type="button" variant="outline" onClick={signLocally} disabled={busy} data-testid="pgp-sign-local">
                        Sign in this browser
                      </Button>
                    )}
                    <label className="block space-y-1 text-sm">
                      Paste signed message or detached signature
                      <Textarea
                        data-testid="pgp-signed-message"
                        value={signedMessage}
                        onChange={event => setSignedMessage(event.target.value)}
                        rows={6}
                        className="bg-black/50 font-mono text-xs"
                        placeholder="-----BEGIN PGP SIGNATURE-----"
                      />
                    </label>
                    <Button type="button" onClick={finishClearsign} disabled={busy || signedMessage.length < 80}>
                      Verify clearsign and continue
                    </Button>
                  </div>
                )}
              </details>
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
            {" · "}
            <Link href="/canary" className="text-[#00ff9d] underline">Warrant canary</Link>
          </p>
          <p className="flex items-center gap-2 font-mono text-[11px] text-zinc-500">
            <KeyRound className="h-3.5 w-3.5" /> Private keys are never uploaded.
          </p>
        </section>
          <PgpWalkthrough
            step={step}
            mode={mode}
            challenge={encryptedMessage || challenge}
            hasLocalKey={Boolean(privateKey)}
            busy={busy}
            onGenerateKey={() => { void generateKeypair(); }}
            onSignLocally={() => { void (method === "clearsign" ? signLocally() : decryptLocally()); }}
          />
        </div>
      </div>
    </div>
  );
}

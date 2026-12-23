import { useMemo, useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, Copy, Download, KeyRound, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export const PGP_WALKTHROUGH_TOGGLE = "New to PGP? Step-by-step walkthrough";

export const PGP_CLI_COMMANDS = {
  generate: "gpg --full-generate-key",
  export: "gpg --armor --export you@example.com",
  clearsignMac: "pbpaste | gpg --clearsign",
  clearsignFile: "gpg --clearsign challenge.txt",
} as const;

type ToolTab = "pgpony" | "browser" | "kleopatra" | "gpg-suite" | "cli";

export const PGPONY_URL = "https://pgpony.app";

const TOOL_TABS: { id: ToolTab; label: string }[] = [
  { id: "pgpony", label: "PGPony" },
  { id: "browser", label: "In-Browser Quickstart" },
  { id: "kleopatra", label: "Kleopatra" },
  { id: "gpg-suite", label: "GPG Suite" },
  { id: "cli", label: "Terminal / CLI" },
];

export type PgpWalkthroughProps = {
  step: 1 | 2;
  mode: "login" | "register";
  challenge?: string;
  hasLocalKey?: boolean;
  busy?: boolean;
  defaultOpen?: boolean;
  onGenerateKey?: () => void;
  onSignLocally?: () => void;
};

function CopyCommand({ command, testId }: { command: string; testId?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch" data-testid={testId}>
      <pre className="min-w-0 flex-1 overflow-x-auto whitespace-pre-wrap break-all border border-[#00ff9d]/25 bg-black/70 px-3 py-2 font-mono text-[11px] leading-relaxed text-[#00ff9d] sm:text-xs">
        {command}
      </pre>
      <Button type="button" size="sm" variant="outline" onClick={copy} className="shrink-0 font-mono text-xs">
        <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

function StepCard({
  number,
  title,
  active,
  children,
  testId,
}: {
  number: number;
  title: string;
  active: boolean;
  children: ReactNode;
  testId: string;
}) {
  return (
    <article
      data-testid={testId}
      className={`space-y-2 border p-3 ${active ? "border-[#00ff9d]/50 bg-[#00ff9d]/5" : "border-white/10 bg-black/30"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={`font-mono text-[11px] tracking-[0.18em] ${active ? "text-[#00ff9d]" : "text-[#f59e0b]"}`}>
          STEP {number}
        </span>
        {active && <span className="font-mono text-[10px] uppercase tracking-wider text-[#00ff9d]">You are here</span>}
      </div>
      <h3 className="font-mono text-sm font-semibold text-[#e8fff4]">{title}</h3>
      <div className="space-y-2 text-sm leading-relaxed text-zinc-300">{children}</div>
    </article>
  );
}

export function PgpWalkthrough({
  step,
  mode,
  challenge = "",
  hasLocalKey = false,
  busy = false,
  defaultOpen = false,
  onGenerateKey,
  onSignLocally,
}: PgpWalkthroughProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<ToolTab>("pgpony");
  const actionLabel = mode === "register" ? "create the account" : "sign in";

  const syncedHint = useMemo(() => {
    if (step === 2) {
      return "The auth card is on Step 2. Copy the encrypted PGP message, decrypt it in PGPony, then paste the short SKY code back.";
    }
    return "The auth card is on Step 1. Paste only your public key. Keep the private key on this device.";
  }, [step]);

  return (
    <section className="cyber-card space-y-4 p-4 sm:p-5" data-testid="pgp-walkthrough">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-3 py-3 text-left"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        data-testid="pgp-walkthrough-toggle"
      >
        <span className="flex items-start gap-2">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#f59e0b]" />
          <span>
            <span className="block font-mono text-sm font-semibold text-[#f59e0b]">{PGP_WALKTHROUGH_TOGGLE}</span>
            <span className="mt-1 block text-xs text-zinc-400">Beginner guide for the same 2-step login and signup flow.</span>
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#f59e0b] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div className={open ? "space-y-5" : "hidden"} data-testid="pgp-walkthrough-panel" hidden={!open}>
        <p className="text-sm text-zinc-300">{syncedHint}</p>

        <div className="space-y-3" data-testid="pgp-walkthrough-steps">
          <StepCard number={1} title="Get and paste your public key" active={step === 1} testId="pgp-walkthrough-step-1">
            <p>
              A PGP identity has two files. The <strong className="text-[#00ff9d]">public key</strong> is safe to share.
              The <strong className="text-[#f59e0b]">private key</strong> is the secret that proves the account is yours.
            </p>
            <p>
              Copy the whole armored block, including the header and footer, then paste it into the public-key box on the
              auth card:
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap border border-[#00ff9d]/20 bg-black/60 p-2 font-mono text-[11px] text-[#00ff9d]">
{`-----BEGIN PGP PUBLIC KEY BLOCK-----
...
-----END PGP PUBLIC KEY BLOCK-----`}
            </pre>
            <p className="flex items-start gap-2 text-[#f59e0b]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              Never paste a private key into the public-key box, a chat, or this website. Skycoin4444 never asks for it
              and never stores it.
            </p>
          </StepCard>

          <StepCard number={2} title="Decrypt-a-Code, then enter the short code" active={step === 2} testId="pgp-walkthrough-step-2">
            <p>
              After the public key is accepted, the server encrypts a one-time code to that key. The code expires in
              about ten minutes and can be used once. Tap <strong>1-Tap Copy Encrypted Message</strong>.
            </p>
            <p>
              In PGPony, decrypt the ASCII-armored block. Copy the short code that looks like
              <span className="font-mono text-xs"> SKY-7K9M-2P4X</span>, then paste it into
              <strong> Enter Decrypted Code</strong> so the site can {actionLabel}.
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap border border-[#00ff9d]/20 bg-black/60 p-2 font-mono text-[11px] text-[#00ff9d]">
{`-----BEGIN PGP MESSAGE-----
...
-----END PGP MESSAGE-----`}
            </pre>
            <p>1-Tap In-Browser Key can decrypt locally if you generated or imported a keypair in this browser. Advanced: Clearsign remains available for desktop tools.</p>
            {challenge ? (
              <p className="font-mono text-[11px] text-zinc-400">A live encrypted message is ready on the auth card. Copy it from there before decrypting.</p>
            ) : (
              <p className="font-mono text-[11px] text-zinc-400">Finish Step 1 first so an encrypted code can be issued.</p>
            )}
          </StepCard>

          <StepCard number={3} title="Backup and safety" active={false} testId="pgp-walkthrough-step-3">
            <p>
              Save the private key and its passphrase offline, such as on an encrypted USB drive or in a password manager
              you control. If you lose both, there is no server-side recovery and no password reset.
            </p>
            <p>
              In PGPony, open <strong>Keyring</strong>, tap your key, then tap <strong>Export Private Key</strong> to save
              an ASCII-armored <span className="font-mono text-xs">.asc</span> backup. Store that file offline.
            </p>
            <p>
              After you paste a public key, compare the fingerprint shown on the auth card with the fingerprint in your
              PGP tool. They must match.
            </p>
            <p className="flex items-start gap-2">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#00ff9d]" />
              Skycoin4444 never sees or stores private keys. The server keeps the public key and checks signatures only.
            </p>
          </StepCard>
        </div>

        <div className="space-y-3" data-testid="pgp-walkthrough-tools">
          <h3 className="font-mono text-sm text-[#00ff9d]">Choose a tool</h3>
          <p className="text-xs text-zinc-400">
            Start with PGPony if you want the same clicks on iPhone, Android, Windows, macOS, and Linux.
          </p>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="PGP tools">
            {TOOL_TABS.map(item => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                data-testid={`pgp-tool-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`border px-2.5 py-1.5 font-mono text-[11px] sm:text-xs ${
                  tab === item.id
                    ? "border-[#00ff9d] bg-[#00ff9d]/15 text-[#00ff9d]"
                    : "border-white/15 text-zinc-300 hover:border-[#00ff9d]/40"
                }`}
              >
                {item.id === "pgpony" ? "PGPony · recommended" : item.label}
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            hidden={tab !== "pgpony"}
            className={tab === "pgpony" ? "space-y-3" : "hidden"}
            data-testid="pgp-tool-panel-pgpony"
          >
            <p className="text-sm text-zinc-300">
              PGPony is the featured beginner path. It is free, keeps keys on your device, and works with the same
              OpenPGP blocks Skycoin4444 expects. Download it from{" "}
              <a href={PGPONY_URL} className="text-[#00ff9d] underline" target="_blank" rel="noreferrer">
                pgpony.app
              </a>
              .
            </p>
            <ol className="list-decimal space-y-3 pl-5 text-sm text-zinc-300" data-testid="pgp-pgpony-steps">
              <li>
                <strong className="text-[#e8fff4]">Install PGPony.</strong> Use the iPhone app, Android from F-Droid or
                the site APK, or PGPony Desktop for Windows, macOS, and Linux at{" "}
                <a href={PGPONY_URL} className="text-[#00ff9d] underline" target="_blank" rel="noreferrer">
                  pgpony.app
                </a>
                .
              </li>
              <li>
                <strong className="text-[#e8fff4]">Generate your key pair</strong> (about 30 seconds). Open the{" "}
                <strong>Keyring</strong> tab, tap <strong>+</strong> (<strong>Generate Key Pair</strong>), enter a{" "}
                <strong>Name</strong> and <strong>Email</strong> (a handle or your real name), keep{" "}
                <strong>Ed25519 + Cv25519</strong> (choose classic v4 for the broadest compatibility, or RSA 4096 if you
                need older tools), set a strong <strong>Passphrase</strong>, then tap <strong>Generate</strong>.
              </li>
              <li>
                <strong className="text-[#e8fff4]">Copy your public key for Skycoin4444 Step 1.</strong> Open the{" "}
                <strong>Exchange</strong> tab, tap your key, then tap <strong>Copy armored block</strong>. The text starts
                with <span className="font-mono text-xs">-----BEGIN PGP PUBLIC KEY BLOCK-----</span>. Paste that into
                Step 1 on /login or /signup. Never paste your private key.
              </li>
              <li>
                <strong className="text-[#e8fff4]">Decrypt-a-Code for Skycoin4444 Step 2.</strong> Tap
                <strong> 1-Tap Copy Encrypted Message</strong> on Skycoin4444, open PGPony&apos;s decrypt surface,
                paste the <span className="font-mono text-xs">-----BEGIN PGP MESSAGE-----</span> block, unlock with
                your passphrase or biometric, then copy the short <span className="font-mono text-xs">SKY-XXXX-XXXX</span> code
                back into <strong>Enter Decrypted Code</strong>.
              </li>
              <li>
                <strong className="text-[#e8fff4]">Back up your private key offline.</strong> Open{" "}
                <strong>Keyring</strong>, tap your key, then tap <strong>Export Private Key</strong>. Save the
                ASCII-armored <span className="font-mono text-xs">.asc</span> file somewhere safe and offline. There is no
                password reset if the key or passphrase is lost.
              </li>
            </ol>
          </div>

          <div
            role="tabpanel"
            hidden={tab !== "browser"}
            className={tab === "browser" ? "space-y-3" : "hidden"}
            data-testid="pgp-tool-panel-browser"
          >
            <p className="text-sm text-zinc-300">
              Easiest path for a first try: generate a local test keypair in this browser, download the backup files, then
              sign the challenge here. Nothing is uploaded except the public key and the later signature.
            </p>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-zinc-300">
              <li>Click generate. The browser downloads <span className="font-mono text-xs">skycoin4444-public-key.asc</span> and <span className="font-mono text-xs">skycoin4444-private-key.asc</span>.</li>
              <li>Keep the private-key file offline. The public key is filled into Step 1 automatically.</li>
              <li>Continue to the challenge, then sign in this browser and submit.</li>
            </ol>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                variant="outline"
                onClick={onGenerateKey}
                disabled={busy || !onGenerateKey}
                data-testid="pgp-walkthrough-generate"
              >
                <Download className="h-4 w-4" /> Generate local test keypair
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onSignLocally}
                disabled={busy || !onSignLocally || !hasLocalKey || !challenge}
                data-testid="pgp-walkthrough-sign"
              >
                Decrypt the code locally
              </Button>
            </div>
            {!hasLocalKey && (
              <p className="text-xs text-zinc-500">Generate a browser keypair first if you want one-click local signing.</p>
            )}
            {hasLocalKey && !challenge && (
              <p className="text-xs text-zinc-500">Continue to Step 2 on the auth card to issue a challenge, then sign it here.</p>
            )}
          </div>

          <div
            role="tabpanel"
            hidden={tab !== "kleopatra"}
            className={tab === "kleopatra" ? "space-y-3" : "hidden"}
            data-testid="pgp-tool-panel-kleopatra"
          >
            <p className="text-sm text-zinc-300">Kleopatra ships with Gpg4win on Windows and is also available on Linux.</p>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-300">
              <li>Open Kleopatra and choose <strong>File → New Key Pair → Create a personal OpenPGP key pair</strong>.</li>
              <li>Enter a name, optionally an email, then click <strong>Create</strong> and set a passphrase you can remember.</li>
              <li>Select the new key, right-click, and choose <strong>Export</strong>. Save the public key as an <span className="font-mono text-xs">.asc</span> file.</li>
              <li>Open that file in Notepad, copy the full <span className="font-mono text-xs">BEGIN PGP PUBLIC KEY BLOCK</span>, and paste it into Step 1.</li>
              <li>On the auth card, continue to the challenge and click <strong>Copy</strong>.</li>
              <li>In Kleopatra open <strong>Notepad</strong>, paste the challenge, then choose <strong>Sign / Encrypt Notepad</strong> (or Decrypt/Verify → Sign). Pick your key, confirm the passphrase, and copy the signed output.</li>
              <li>Paste the <span className="font-mono text-xs">BEGIN PGP SIGNED MESSAGE</span> block into Step 2 and verify.</li>
            </ol>
          </div>

          <div
            role="tabpanel"
            hidden={tab !== "gpg-suite"}
            className={tab === "gpg-suite" ? "space-y-3" : "hidden"}
            data-testid="pgp-tool-panel-gpg-suite"
          >
            <p className="text-sm text-zinc-300">GPG Suite is the usual macOS desktop package. It includes GPG Keychain.</p>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-300">
              <li>Open <strong>GPG Keychain</strong> and click <strong>New</strong>.</li>
              <li>Enter a name and email, set a passphrase, and generate the key.</li>
              <li>Select the key and choose <strong>Export</strong>. Save the public key, not the secret key.</li>
              <li>Open the exported file, copy the <span className="font-mono text-xs">BEGIN PGP PUBLIC KEY BLOCK</span>, and paste it into Step 1.</li>
              <li>Continue to the challenge and copy the exact text.</li>
              <li>
                Clearsign with GPG Services, or in Terminal run <span className="font-mono text-xs">pbpaste | gpg --clearsign</span> after copying the challenge.
              </li>
              <li>Paste the signed message back into Step 2.</li>
            </ol>
          </div>

          <div
            role="tabpanel"
            hidden={tab !== "cli"}
            className={tab === "cli" ? "space-y-3" : "hidden"}
            data-testid="pgp-tool-panel-cli"
          >
            <p className="text-sm text-zinc-300">
              These GnuPG commands work in Terminal on macOS and Linux, and in a Gpg4win shell on Windows. Replace
              <span className="font-mono text-xs"> you@example.com</span> with the email or user id on your key.
            </p>
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#f59e0b]">Create a keypair</p>
              <CopyCommand command={PGP_CLI_COMMANDS.generate} testId="pgp-cli-generate" />
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#f59e0b]">Export the public key</p>
              <CopyCommand command={PGP_CLI_COMMANDS.export} testId="pgp-cli-export" />
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#f59e0b]">Clearsign on macOS after copying the challenge</p>
              <CopyCommand command={PGP_CLI_COMMANDS.clearsignMac} testId="pgp-cli-clearsign-mac" />
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#f59e0b]">Clearsign a saved challenge file</p>
              <CopyCommand command={PGP_CLI_COMMANDS.clearsignFile} testId="pgp-cli-clearsign-file" />
            </div>
            <p className="text-sm text-zinc-300">
              Paste the exported public key into Step 1. After signing, paste the clearsigned output, including both
              BEGIN and END lines, into Step 2.
            </p>
          </div>
        </div>

        <div className="space-y-2" data-testid="pgp-walkthrough-troubleshooting">
          <h3 className="font-mono text-sm text-[#00ff9d]">Troubleshooting</h3>
          <details className="border border-white/10 bg-black/30 p-3" data-testid="pgp-trouble-no-public-key">
            <summary className="cursor-pointer font-mono text-xs text-[#f59e0b]">No public key found / key is not registered</summary>
            <p className="mt-2 text-sm text-zinc-300">
              Login only works for a key that is already enrolled. Confirm you pasted the public key, not a signature or
              private key, and that the fingerprint matches. If this host still has registration closed, existing accounts
              can sign in at /login, but new signup stays unavailable.
            </p>
          </details>
          <details className="border border-white/10 bg-black/30 p-3" data-testid="pgp-trouble-expired">
            <summary className="cursor-pointer font-mono text-xs text-[#f59e0b]">Expired challenge</summary>
            <p className="mt-2 text-sm text-zinc-300">
              Decrypt-a-Code challenges last about ten minutes and can be used once. If you see “Challenge expired or already used,”
              go back to Step 1, request a new encrypted message, and decrypt that new block.
            </p>
          </details>
          <details className="border border-white/10 bg-black/30 p-3" data-testid="pgp-trouble-whitespace">
            <summary className="cursor-pointer font-mono text-xs text-[#f59e0b]">Whitespace or header issues</summary>
            <p className="mt-2 text-sm text-zinc-300">
              Include the full BEGIN and END lines. Do not wrap the block in extra quotes or Markdown fences. Sign the
              challenge exactly as copied. Extra blank lines inside a public key, or a missing header, will make the key
              unreadable.
            </p>
          </details>
          <details className="border border-white/10 bg-black/30 p-3" data-testid="pgp-trouble-registration-flag">
            <summary className="cursor-pointer font-mono text-xs text-[#f59e0b]">ENABLE_PGP_REGISTRATION=false on production vs staging</summary>
            <p className="mt-2 text-sm text-zinc-300">
              Production stays fail-closed: ENABLE_PGP_REGISTRATION is false by default, and new enrollment returns HTTP
              503. Staging may set the flag to true after review. Login with an existing key still works on /login either
              way. ENABLE_FINANCIAL_FEATURES stays false by default in production.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}

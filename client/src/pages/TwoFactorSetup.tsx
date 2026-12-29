import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function TwoFactorSetup() {
  const { user } = useAuth();
  const status = trpc.ecosystem.totpStatus.useQuery(undefined, { enabled: Boolean(user) });
  const start = trpc.ecosystem.totpStart.useMutation();
  const confirm = trpc.ecosystem.totpConfirm.useMutation({ onSuccess: () => status.refetch() });
  const disable = trpc.ecosystem.totpDisable.useMutation({ onSuccess: () => status.refetch() });
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const onConfirm = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await confirm.mutateAsync({ code });
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm the authenticator code.");
    }
  };

  return (
    <div className="container mx-auto max-w-xl px-4 py-10" data-testid="two-factor-setup">
      <h1 className="mb-2 text-3xl font-black text-white">Two-factor authentication</h1>
      <p className="mb-4 text-sm leading-6 text-slate-300">
        Email accounts can add an authenticator app (TOTP). PGP sign-in is unchanged: private keys stay in the browser and are never uploaded.
      </p>
      {!user && (
        <p className="text-sm text-slate-300">
          <Link href="/login" className="text-cyan-300 underline">Sign in</Link> with an email account to enroll.
        </p>
      )}
      {user && status.data?.eligible === false && (
        <p className="text-sm text-amber-200">This account uses PGP. Two-factor TOTP is offered for email accounts. Your PGP private key stays in the browser.</p>
      )}
      {user && status.data?.eligible && (
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Status: {status.data.enabled ? "Enabled" : "Not enabled"}
          </p>
          {!status.data.enabled && (
            <Button
              onClick={() => {
                setError("");
                void start.mutateAsync().catch((err) => setError(err instanceof Error ? err.message : "Could not start 2FA setup."));
              }}
            >
              Start authenticator setup
            </Button>
          )}
          {start.data && (
            <div className="rounded-2xl border border-white/10 p-4 text-sm text-slate-300">
              <p className="mb-2">Add this secret to your authenticator app:</p>
              <p className="break-all font-mono text-cyan-200">{start.data.secret}</p>
              <p className="mt-2 break-all text-xs text-slate-500">{start.data.otpauthUrl}</p>
            </div>
          )}
          {!status.data.enabled && start.data && (
            <form onSubmit={onConfirm} className="space-y-3">
              <label className="block text-sm text-slate-300">
                6-digit code
                <Input value={code} onChange={(event) => setCode(event.target.value)} className="mt-1 bg-black/40" inputMode="numeric" />
              </label>
              <Button type="submit">Confirm and enable</Button>
            </form>
          )}
          {status.data.enabled && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setError("");
                void disable.mutateAsync({ code }).catch((err) => setError(err instanceof Error ? err.message : "Could not disable 2FA."));
              }}
              className="space-y-3"
            >
              <label className="block text-sm text-slate-300">
                Enter a current code to disable 2FA
                <Input value={code} onChange={(event) => setCode(event.target.value)} className="mt-1 bg-black/40" inputMode="numeric" />
              </label>
              <Button type="submit" variant="outline">Disable 2FA</Button>
            </form>
          )}
        </div>
      )}
      {error && <p className="mt-4 text-sm text-amber-200">{error}</p>}
    </div>
  );
}

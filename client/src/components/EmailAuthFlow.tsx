import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail } from "lucide-react";

type AuthStatus = {
  emailLoginEnabled: boolean;
  emailProviderConfigured: boolean;
  emailVerificationEnabled: boolean;
  passwordResetEnabled: boolean;
  magicLinkEnabled: boolean;
};

type Mode = "signin" | "signup" | "reset" | "magic";

const PASSWORD_HINT = "Use at least 12 characters with a letter and a number.";

function clientPasswordPolicyError(password: string): string | null {
  if (password.length < 12 || password.length > 128) {
    return "Password must be 12-128 characters.";
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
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

export function EmailAuthFlow({ initialMode }: { initialMode: "login" | "register" }) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [mode, setMode] = useState<Mode>(initialMode === "register" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [token, setToken] = useState("");
  const [totpChallenge, setTotpChallenge] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const magicConsumed = useRef(false);

  useEffect(() => {
    fetch("/api/auth/status")
      .then((response) => response.json())
      .then(setStatus)
      .catch(() => setStatus({
        emailLoginEnabled: false,
        emailProviderConfigured: false,
        emailVerificationEnabled: false,
        passwordResetEnabled: false,
        magicLinkEnabled: false,
      }));
    const params = new URLSearchParams(window.location.search);
    const magic = params.get("magic");
    const magicEmail = params.get("email");
    if (magic && magicEmail) {
      setEmail(magicEmail);
      setToken(magic);
      setMode("magic");
    }
  }, []);

  const enabled = Boolean(status?.emailLoginEnabled);
  const helper = useMemo(() => {
    if (!status) return "Checking whether email login is enabled on this host.";
    if (!enabled) return "Email login stays off until ENABLE_EMAIL_LOGIN=true. PGP sign-in remains available.";
    if (status.emailProviderConfigured) {
      return "Use email and a password. Password reset and email codes are available on this host. PGP accounts without a password should use the PGP tab, then add email login in Settings. Admin access stays PGP-only.";
    }
    return "Use email and a password. Password reset and email codes stay unavailable until an email provider is configured. PGP remains available on the PGP tab.";
  }, [enabled, status]);

  const submit = async () => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const policy = clientPasswordPolicyError(password);
        if (policy) throw new Error(policy);
        await postJson("/api/auth/email/register", { email, password, username: username || undefined });
        window.location.assign("/dashboard");
        return;
      }
      if (mode === "signin") {
        if (totpChallenge) {
          await postJson("/api/auth/email/totp", { challengeId: totpChallenge, code: totpCode });
          window.location.assign("/dashboard");
          return;
        }
        const result = await postJson("/api/auth/email/login", { email, password });
        if (result.requiresTotp && result.challengeId) {
          setTotpChallenge(result.challengeId);
          setMessage("Enter the 6-digit code from your authenticator app.");
          return;
        }
        window.location.assign("/dashboard");
        return;
      }
      if (mode === "reset") {
        if (!token) {
          const result = await postJson("/api/auth/email/reset/request", { email });
          setMessage(result.message || "If that email can receive mail, a reset message is on the way.");
          return;
        }
        const policy = clientPasswordPolicyError(password);
        if (policy) throw new Error(policy);
        await postJson("/api/auth/email/reset/confirm", { email, token, password });
        setMessage("Password updated. You can sign in now.");
        setMode("signin");
        setToken("");
        return;
      }
      if (!token) {
        const result = await postJson("/api/auth/email/magic/request", { email });
        setMessage(result.message || "If that email can receive mail, a sign-in code is on the way.");
        return;
      }
      if (totpChallenge) {
        await postJson("/api/auth/email/totp", { challengeId: totpChallenge, code: totpCode });
        window.location.assign("/dashboard");
        return;
      }
      const magicResult = await postJson("/api/auth/email/magic/consume", { email, token });
      if (magicResult.requiresTotp && magicResult.challengeId) {
        setTotpChallenge(magicResult.challengeId);
        setMessage("Enter the 6-digit code from your authenticator app.");
        return;
      }
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!status?.magicLinkEnabled || magicConsumed.current) return;
    if (mode !== "magic" || !email || !token) return;
    magicConsumed.current = true;
    void submit();
  }, [status, mode, email, token]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || !enabled) return;
    void submit();
  };

  const needsPassword = mode === "signin" || mode === "signup" || (mode === "reset" && Boolean(token));
  const livePolicyError = (mode === "signup" || (mode === "reset" && Boolean(token))) && password
    ? clientPasswordPolicyError(password)
    : null;
  const submitDisabled = busy || !enabled || !email || (needsPassword && !password && !totpChallenge) || ((mode === "reset" || mode === "magic") && Boolean(token) && token.length < 6 && !totpChallenge) || (Boolean(totpChallenge) && totpCode.length < 6);

  return (
    <section className="cyber-card max-w-full space-y-4 overflow-x-hidden p-4 sm:p-5" data-testid="email-auth-card">
      <div className="inline-flex items-center gap-2 border border-[#00ff9d]/30 bg-[#00ff9d]/10 px-3 py-1 font-mono text-xs tracking-[0.2em] text-[#00ff9d]">
        <Mail className="h-4 w-4" /> EMAIL LOGIN
      </div>
      <h2 className="font-mono text-2xl font-bold tracking-tight">
        {mode === "signup" ? "Create an email account" : mode === "reset" ? "Reset password" : mode === "magic" ? "Email code or magic link" : "Sign in with email"}
      </h2>
      <p className="text-sm text-zinc-300">{helper}</p>
      {!status && <div className="h-10 animate-pulse border border-[#00ff9d]/15 bg-black/30" aria-busy="true" aria-label="Checking email login status" />}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={mode === "signin" ? "default" : "outline"} onClick={() => setMode("signin")}>Sign in</Button>
        <Button type="button" variant={mode === "signup" ? "default" : "outline"} onClick={() => setMode("signup")} disabled={!enabled}>Sign up</Button>
      </div>
      <form className="space-y-4" onSubmit={onSubmit} data-testid="email-auth-form">
        <label className="block space-y-1 text-sm">
          Email
          <Input data-testid="email-address" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="bg-black/50" placeholder="you@example.com" />
        </label>
        {mode === "signup" && (
          <label className="block space-y-1 text-sm">
            Handle (optional)
            <Input data-testid="email-username" name="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="bg-black/50 font-mono" placeholder="sky_user" />
          </label>
        )}
        {totpChallenge && (
          <label className="block space-y-1 text-sm">
            Authenticator code
            <Input data-testid="email-totp" name="totp" inputMode="numeric" value={totpCode} onChange={(event) => setTotpCode(event.target.value)} className="bg-black/50 font-mono" />
          </label>
        )}
        {needsPassword && (
          <label className="block space-y-1 text-sm">
            Password
            <Input data-testid="email-password" name="password" type="password" autoComplete={mode === "signup" || mode === "reset" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="bg-black/50" />
          </label>
        )}
        {(mode === "reset" || mode === "magic") && (
          <label className="block space-y-1 text-sm">
            {mode === "magic" ? "One-time code or magic token" : "Reset token"}
            <Input data-testid="email-token" name="token" value={token} onChange={(event) => setToken(event.target.value)} className="bg-black/50 font-mono" />
          </label>
        )}
        {(mode === "signup" || (mode === "reset" && token)) && (
          <p className="text-xs text-zinc-400" data-testid="email-password-hint">{PASSWORD_HINT}</p>
        )}
        {livePolicyError && (
          <p className="text-sm text-[#f59e0b]" data-testid="email-password-policy">{livePolicyError}</p>
        )}
        <Button type="submit" className="min-h-12 w-full" disabled={submitDisabled} data-testid="email-submit">
          {busy ? "Working…" : mode === "signup" ? "Create account" : mode === "reset" ? (token ? "Set new password" : "Send reset email") : mode === "magic" ? (token ? "Verify code" : "Send sign-in code") : "Sign in"}
        </Button>
      </form>
      <div className="flex flex-wrap gap-3 text-xs">
        {status?.passwordResetEnabled && (
          <button type="button" className="text-[#00ff9d] underline" onClick={() => setMode("reset")}>Forgot password</button>
        )}
        {status?.magicLinkEnabled && (
          <button type="button" className="text-[#00ff9d] underline" onClick={() => setMode("magic")}>Email me a code</button>
        )}
        <Link href="/explore" className="text-[#00ff9d] underline">Browse as guest</Link>
      </div>
      {message && <p className="text-sm text-[#00ff9d]" data-testid="email-auth-message">{message}</p>}
      {error && <p className="text-sm text-[#f59e0b]" data-testid="email-auth-error">{error}</p>}
    </section>
  );
}

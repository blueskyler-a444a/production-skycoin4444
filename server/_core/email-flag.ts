/** Production default is off. Email login stays fail-closed unless ENABLE_EMAIL_LOGIN=true. */
export function isEmailLoginEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return env.ENABLE_EMAIL_LOGIN === "true";
}

export function isEmailProviderConfigured(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const from = String(env.EMAIL_FROM ?? "").trim();
  if (!from) return false;
  const resend = String(env.RESEND_API_KEY ?? "").trim();
  if (resend) return true;
  const smtpHost = String(env.SMTP_HOST ?? "").trim();
  const smtpUser = String(env.SMTP_USER ?? "").trim();
  const smtpPass = String(env.SMTP_PASS ?? "").trim();
  return Boolean(smtpHost && smtpUser && smtpPass);
}

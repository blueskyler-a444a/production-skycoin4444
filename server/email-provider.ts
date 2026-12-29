import { isEmailProviderConfigured } from "./_core/email-flag";

export type OutboundEmail = {
  to: string;
  subject: string;
  text: string;
};

const captured: OutboundEmail[] = [];

export function resetCapturedEmail() {
  captured.length = 0;
}

export function peekCapturedEmail(): OutboundEmail[] {
  return [...captured];
}

function captureEnabled() {
  return process.env.EMAIL_TEST_CAPTURE === "1" || process.env.NODE_ENV === "test";
}

export async function sendAuthEmail(message: OutboundEmail): Promise<boolean> {
  if (!isEmailProviderConfigured() && !captureEnabled()) return false;
  if (captureEnabled()) {
    captured.push({ ...message });
    if (!isEmailProviderConfigured()) return true;
  }
  const from = String(process.env.EMAIL_FROM ?? "").trim();
  const resendKey = String(process.env.RESEND_API_KEY ?? "").trim();
  try {
    if (resendKey) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${resendKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
        }),
      });
      return response.ok;
    }
    const host = String(process.env.SMTP_HOST ?? "").trim();
    const port = Number(process.env.SMTP_PORT || 587);
    const user = String(process.env.SMTP_USER ?? "").trim();
    const pass = String(process.env.SMTP_PASS ?? "").trim();
    if (!host || !user || !pass) return false;
    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
    return true;
  } catch {
    return false;
  }
}

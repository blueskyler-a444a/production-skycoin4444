import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TwoFactorSetup() {
  return (
    <HonestPreviewPage
      feature="Two-factor authentication"
      title="Authenticator enrollment is unpublished"
      description="This page does not issue a shared TOTP secret, QR code, backup codes, or a verified 2FA enrollment."
      details="Any six-digit code is not accepted as proof of setup. Account security stays on the current session until a real authenticator service is connected."
      primaryHref="/settings"
      primaryLabel="Account settings"
      secondaryHref="/security"
      secondaryLabel="Security status"
    />
  );
}

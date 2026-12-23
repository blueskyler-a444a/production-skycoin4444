import * as openpgp from "openpgp";
import { CANARY_STATEMENT, OFFICIAL_SITE_DOMAINS, isOfficialDomain } from "@shared/trust-canary";

export async function getCanaryPayload() {
  const lastVerified = process.env.CANARY_LAST_VERIFIED || new Date().toISOString().slice(0, 10);
  const statement = `${CANARY_STATEMENT}\nLast verified: ${lastVerified}`;
  const privateKeyArmored = process.env.CANARY_PGP_PRIVATE_KEY;
  const publicKeyArmored = process.env.CANARY_PGP_PUBLIC_KEY || null;
  let signature: string | null = null;
  let fingerprint: string | null = process.env.CANARY_PGP_FINGERPRINT || null;
  let signed = false;

  if (publicKeyArmored?.includes("BEGIN PGP PUBLIC KEY BLOCK")) {
    try {
      const key = await openpgp.readKey({ armoredKey: publicKeyArmored });
      fingerprint = key.getFingerprint().toUpperCase();
    } catch {
      fingerprint = process.env.CANARY_PGP_FINGERPRINT || null;
    }
  }

  if (privateKeyArmored?.includes("BEGIN PGP PRIVATE KEY BLOCK")) {
    try {
      const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
      signature = await openpgp.sign({
        message: await openpgp.createCleartextMessage({ text: statement }),
        signingKeys: privateKey,
      });
      signed = true;
      fingerprint = privateKey.getFingerprint().toUpperCase();
    } catch {
      signature = null;
      signed = false;
    }
  }

  return {
    domains: [...OFFICIAL_SITE_DOMAINS],
    statement,
    signature,
    fingerprint,
    signed,
    lastVerified,
    publicKey: publicKeyArmored,
    note: signed
      ? "Verify the clearsigned statement against the published fingerprint."
      : "This host has not configured CANARY_PGP_PRIVATE_KEY. Domain checks still apply.",
  };
}

export function checkDomainAuthenticity(domain: string) {
  const authentic = isOfficialDomain(domain);
  return {
    domain,
    authentic,
    officialDomains: [...OFFICIAL_SITE_DOMAINS],
    message: authentic
      ? "This hostname matches an official Skycoin4444 domain."
      : "This hostname is not an official Skycoin4444 domain. Leave the site if you expected the authentic service.",
  };
}

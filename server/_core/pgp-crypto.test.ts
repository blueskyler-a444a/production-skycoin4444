import { describe, expect, it } from "vitest";
import * as openpgp from "openpgp";
import {
  containsPrivateKeyMaterial,
  fingerprintOf,
  readArmoredPublicKey,
  signChallengeForTests,
  verifyDetachedSignature,
  verifySignedChallenge,
} from "./pgp-crypto";

async function makeKeypair() {
  return openpgp.generateKey({
    type: "ecc",
    curve: "nistP256",
    userIDs: [{ name: "pgp-test" }],
    format: "armored",
  });
}

describe("PGP challenge verification", () => {
  it("accepts a detached signature over the exact challenge", async () => {
    const keys = await makeKeypair();
    const publicKey = await readArmoredPublicKey(keys.publicKey);
    const challenge = "SKYCOIN4444 LOGIN\nNonce: abc\nPurpose: Authenticate this account only.";
    const signature = await signChallengeForTests({
      privateKeyArmored: keys.privateKey,
      challenge,
    });
    await expect(
      verifyDetachedSignature({
        publicKeyArmored: keys.publicKey,
        challenge,
        signatureArmored: signature,
      }),
    ).resolves.toBe(true);
    expect(fingerprintOf(publicKey)).toMatch(/^[A-F0-9]{40}$/);
  });

  it("rejects a signature over a different challenge", async () => {
    const keys = await makeKeypair();
    const signature = await signChallengeForTests({
      privateKeyArmored: keys.privateKey,
      challenge: "original-challenge",
    });
    await expect(
      verifyDetachedSignature({
        publicKeyArmored: keys.publicKey,
        challenge: "tampered-challenge",
        signatureArmored: signature,
      }),
    ).resolves.toBe(false);
  });

  it("accepts a clearsigned challenge", async () => {
    const keys = await makeKeypair();
    const challenge = "SKYCOIN4444 LOGIN\nNonce: abc\nPurpose: Authenticate this account only.";
    const privateKey = await openpgp.readPrivateKey({ armoredKey: keys.privateKey });
    const signed = await openpgp.sign({
      message: await openpgp.createCleartextMessage({ text: challenge }),
      signingKeys: privateKey,
    });
    await expect(
      verifySignedChallenge({
        publicKeyArmored: keys.publicKey,
        challenge,
        proof: signed,
      }),
    ).resolves.toBe(true);
  });

  it("rejects private key material submitted as a public key", async () => {
    const keys = await makeKeypair();
    expect(containsPrivateKeyMaterial(keys.privateKey)).toBe(true);
    await expect(readArmoredPublicKey(keys.privateKey)).rejects.toThrow(/Private key material/);
  });
});

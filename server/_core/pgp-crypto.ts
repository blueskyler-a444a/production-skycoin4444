import * as openpgp from "openpgp";

const fingerprintPattern = /^[A-F0-9]{40,64}$/;

export function normalizeFingerprint(value: string): string {
  return value.replace(/\s/g, "").toUpperCase();
}

export function isValidFingerprint(value: string): boolean {
  return fingerprintPattern.test(normalizeFingerprint(value));
}

export function containsPrivateKeyMaterial(armored: string): boolean {
  return /BEGIN PGP PRIVATE KEY BLOCK/i.test(armored);
}

export async function readArmoredPublicKey(armoredKey: string) {
  if (containsPrivateKeyMaterial(armoredKey)) {
    throw new Error("Private key material must never be sent to the server.");
  }
  if (!armoredKey.includes("BEGIN PGP PUBLIC KEY BLOCK")) {
    throw new Error("A PGP public key block is required.");
  }
  const key = await openpgp.readKey({ armoredKey });
  if (key.isPrivate()) {
    throw new Error("Private key material must never be sent to the server.");
  }
  const expiration = await key.getExpirationTime();
  if (expiration instanceof Date && expiration.getTime() <= Date.now()) {
    throw new Error("This PGP key is expired.");
  }
  return key;
}

export function fingerprintOf(key: openpgp.Key | openpgp.PrivateKey): string {
  return key.getFingerprint().toUpperCase();
}

export async function verifyDetachedSignature(options: {
  publicKeyArmored: string;
  challenge: string;
  signatureArmored: string;
}): Promise<boolean> {
  const key = await readArmoredPublicKey(options.publicKeyArmored);
  const message = await openpgp.createMessage({ text: options.challenge });
  const signature = await openpgp.readSignature({
    armoredSignature: options.signatureArmored,
  });
  const verification = await openpgp.verify({
    message,
    signature,
    verificationKeys: key,
  });
  const valid = await Promise.all(
    verification.signatures.map(item =>
      item.verified.then(() => true).catch(() => false),
    ),
  );
  return valid.some(Boolean);
}

export async function signChallengeForTests(options: {
  privateKeyArmored: string;
  challenge: string;
  passphrase?: string;
}): Promise<string> {
  const privateKey = await openpgp.readPrivateKey({
    armoredKey: options.privateKeyArmored,
  });
  const signingKey = options.passphrase
    ? await openpgp.decryptKey({ privateKey, passphrase: options.passphrase })
    : privateKey;
  return openpgp.sign({
    message: await openpgp.createMessage({ text: options.challenge }),
    signingKeys: signingKey,
    detached: true,
  });
}

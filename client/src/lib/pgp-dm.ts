import * as openpgp from "openpgp";

export async function encryptForPeer(plaintext: string, armoredPublicKey: string) {
  const publicKey = await openpgp.readKey({ armoredKey: armoredPublicKey });
  const message = await openpgp.createMessage({ text: plaintext });
  return String(await openpgp.encrypt({ message, encryptionKeys: publicKey, format: "armored" }));
}

export async function decryptWithPrivateKey(ciphertext: string, armoredPrivateKey: string, passphrase?: string) {
  const privateKey = await openpgp.decryptKey({
    privateKey: await openpgp.readPrivateKey({ armoredKey: armoredPrivateKey }),
    passphrase,
  });
  const message = await openpgp.readMessage({ armoredMessage: ciphertext });
  const decrypted = await openpgp.decrypt({ message, decryptionKeys: privateKey });
  return String(decrypted.data);
}

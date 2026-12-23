#!/usr/bin/env node
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

function deriveKey(passphrase, salt) {
  return scryptSync(passphrase, salt, 32);
}

export function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function encryptFile(inputPath, outputPath, passphrase) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = deriveKey(passphrase, salt);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(readFileSync(inputPath)), cipher.final()]);
  const tag = cipher.getAuthTag();
  writeFileSync(outputPath, Buffer.concat([Buffer.from('SKYB1'), salt, iv, tag, encrypted]));
}

export function decryptFile(inputPath, outputPath, passphrase) {
  const payload = readFileSync(inputPath);
  if (payload.subarray(0, 5).toString() !== 'SKYB1') throw new Error('Unrecognized encrypted backup header');
  const salt = payload.subarray(5, 21);
  const iv = payload.subarray(21, 33);
  const tag = payload.subarray(33, 49);
  const encrypted = payload.subarray(49);
  const decipher = createDecipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  decipher.setAuthTag(tag);
  writeFileSync(outputPath, Buffer.concat([decipher.update(encrypted), decipher.final()]));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [command, inputPath, outputPath] = process.argv.slice(2);
  const passphrase = process.env.BACKUP_PASSPHRASE;
  if (!passphrase) {
    console.error('BACKUP_PASSPHRASE is required');
    process.exit(1);
  }
  if (command === 'encrypt') encryptFile(inputPath, outputPath, passphrase);
  else if (command === 'decrypt') decryptFile(inputPath, outputPath, passphrase);
  else if (command === 'checksum') console.log(sha256File(inputPath));
  else {
    console.error('Usage: encrypted-backup.mjs encrypt|decrypt|checksum <input> [output]');
    process.exit(1);
  }
}

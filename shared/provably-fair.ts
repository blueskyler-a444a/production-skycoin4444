/** HMAC-SHA256 seed / client seed / nonce / cursor scheme for guest games. */

export function fairMessage(clientSeed: string, nonce: number, cursor = 0) {
  return `${clientSeed}:${nonce}:${cursor}`;
}

export function bytesToFloat(hex: string, cursor = 0) {
  const start = (cursor * 8) % Math.max(8, hex.length - 7);
  const slice = hex.slice(start, start + 8) || hex.slice(0, 8);
  return (Number.parseInt(slice, 16) >>> 0) / 0x1_0000_0000;
}

export function digestToRoll(digest: string, cursor = 0) {
  const start = (cursor * 8) % Math.max(8, digest.length - 7);
  return Number.parseInt(digest.slice(start, start + 8) || digest.slice(0, 8), 16) >>> 0;
}

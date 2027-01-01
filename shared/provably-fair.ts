/** HMAC-SHA256 seed / client seed / nonce / cursor scheme for guest games. */

function hexSlice(hex: string, cursor: number): string {
  if (!/^[0-9a-fA-F]{8,}$/.test(hex)) {
    throw new Error("Fairness digest must be at least 8 hex characters");
  }
  if (!Number.isInteger(cursor) || cursor < 0) {
    throw new Error("Fairness cursor must be a non-negative integer");
  }
  const start = (cursor * 8) % Math.max(8, hex.length - 7);
  return hex.slice(start, start + 8);
}

export function fairMessage(clientSeed: string, nonce: number, cursor = 0) {
  return `${clientSeed}:${nonce}:${cursor}`;
}

export function bytesToFloat(hex: string, cursor = 0) {
  return (Number.parseInt(hexSlice(hex, cursor), 16) >>> 0) / 0x1_0000_0000;
}

export function digestToRoll(digest: string, cursor = 0) {
  return Number.parseInt(hexSlice(digest, cursor), 16) >>> 0;
}

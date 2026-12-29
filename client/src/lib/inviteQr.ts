/** Minimal QR encoder for short invite URLs. Byte mode, ECC L, versions 1-4. */

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255]!;
})();

function gfMul(a: number, b: number) {
  if (!a || !b) return 0;
  return EXP[LOG[a]! + LOG[b]!]!;
}

function rsGenerator(degree: number) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]!;
      next[j + 1] ^= gfMul(poly[j]!, EXP[i]!);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], degree: number) {
  const gen = rsGenerator(degree);
  const ecc = new Array(degree).fill(0);
  for (const value of data) {
    const factor = value ^ ecc[0]!;
    ecc.shift();
    ecc.push(0);
    for (let i = 0; i < degree; i += 1) ecc[i] ^= gfMul(gen[i + 1]!, factor);
  }
  return ecc;
}

const VERSIONS = [
  { version: 1, size: 21, data: 19, ecc: 7 },
  { version: 2, size: 25, data: 34, ecc: 10 },
  { version: 3, size: 29, data: 55, ecc: 15 },
  { version: 4, size: 33, data: 80, ecc: 20 },
];

function chooseVersion(length: number) {
  return VERSIONS.find((item) => length + 2 <= item.data) ?? null;
}

function bitsToBytes(bits: number[]) {
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8; j += 1) value = (value << 1) | (bits[i + j] ?? 0);
    bytes.push(value);
  }
  return bytes;
}

function encodeData(text: string, dataBytes: number) {
  const payload = Array.from(new TextEncoder().encode(text));
  const bits: number[] = [0, 1, 0, 0];
  for (let i = 7; i >= 0; i -= 1) bits.push((payload.length >> i) & 1);
  for (const byte of payload) {
    for (let i = 7; i >= 0; i -= 1) bits.push((byte >> i) & 1);
  }
  bits.push(0, 0, 0, 0);
  while (bits.length % 8 !== 0) bits.push(0);
  const bytes = bitsToBytes(bits);
  const pads = [0xec, 0x11];
  let pad = 0;
  while (bytes.length < dataBytes) {
    bytes.push(pads[pad % 2]!);
    pad += 1;
  }
  return bytes.slice(0, dataBytes);
}

function placeFinder(modules: number[][], reserved: boolean[][], row: number, col: number) {
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || cc < 0 || rr >= modules.length || cc >= modules.length) continue;
      const on = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      modules[rr]![cc] = on ? 1 : 0;
      reserved[rr]![cc] = true;
    }
  }
}

function maskBit(mask: number, row: number, col: number) {
  switch (mask) {
    case 0: return (row + col) % 2 === 0;
    case 1: return row % 2 === 0;
    case 2: return col % 3 === 0;
    case 3: return (row + col) % 3 === 0;
    case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function formatBits(mask: number) {
  let data = (0b01 << 3) | mask;
  let bits = data << 10;
  const gen = 0b10100110111;
  for (let i = 14; i >= 10; i -= 1) {
    if ((bits >> i) & 1) bits ^= gen << (i - 10);
  }
  return ((data << 10) | bits) ^ 0b101010000010010;
}

export function qrMatrix(text: string) {
  const version = chooseVersion(new TextEncoder().encode(text).length);
  if (!version) return null;
  const data = encodeData(text, version.data);
  const codewords = [...data, ...rsEncode(data, version.ecc)];
  const size = version.size;
  const modules = Array.from({ length: size }, () => Array(size).fill(0));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));
  placeFinder(modules, reserved, 0, 0);
  placeFinder(modules, reserved, 0, size - 7);
  placeFinder(modules, reserved, size - 7, 0);
  for (let i = 8; i < size - 8; i += 1) {
    modules[6]![i] = i % 2 === 0 ? 1 : 0;
    modules[i]![6] = i % 2 === 0 ? 1 : 0;
    reserved[6]![i] = true;
    reserved[i]![6] = true;
  }
  modules[size - 8]![8] = 1;
  reserved[size - 8]![8] = true;
  for (let i = 0; i < 9; i += 1) {
    reserved[8]![i] = true;
    reserved[i]![8] = true;
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8]![size - 1 - i] = true;
    reserved[size - 1 - i]![8] = true;
  }
  const bits: number[] = [];
  for (const byte of codewords) {
    for (let i = 7; i >= 0; i -= 1) bits.push((byte >> i) & 1);
  }
  let bitIndex = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < size; i += 1) {
      const row = upward ? size - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (reserved[row]![c]) continue;
        modules[row]![c] = bits[bitIndex] ?? 0;
        bitIndex += 1;
      }
    }
    upward = !upward;
  }
  const mask = 0;
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (!reserved[row]![col] && maskBit(mask, row, col)) modules[row]![col] ^= 1;
    }
  }
  const format = formatBits(mask);
  const formatPositions = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const formatPositionsB = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1],
  ];
  for (let i = 0; i < 15; i += 1) {
    const bit = (format >> (14 - i)) & 1;
    const [r1, c1] = formatPositions[i]!;
    const [r2, c2] = formatPositionsB[i]!;
    modules[r1]![c1] = bit;
    modules[r2]![c2] = bit;
  }
  return modules;
}

export function qrSvg(text: string, size = 168) {
  const matrix = qrMatrix(text);
  if (!matrix) return "";
  const dim = matrix.length;
  const cells = matrix.flatMap((row, r) => row.map((value, c) => (value ? `<rect x="${c}" y="${r}" width="1" height="1" />` : ""))).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${dim + 2} ${dim + 2}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${dim + 2}" height="${dim + 2}" fill="#fff"/> <g fill="#000">${cells}</g></svg>`;
}

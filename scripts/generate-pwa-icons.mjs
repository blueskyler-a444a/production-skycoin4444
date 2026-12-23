import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "client", "public", "icons");
mkdirSync(root, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const i = row + 1 + x * 4;
      const nx = x / size;
      const ny = y / size;
      const edge = nx < 0.08 || ny < 0.08 || nx > 0.92 || ny > 0.92;
      const ring = Math.hypot(nx - 0.5, ny - 0.5);
      raw[i] = edge ? 0 : ring < 0.34 ? 0 : 7;
      raw[i + 1] = edge ? 255 : ring < 0.34 ? 255 : 9;
      raw[i + 2] = edge ? 157 : ring < 0.34 ? 157 : 13;
      raw[i + 3] = 255;
      if (ring > 0.28 && ring < 0.34) {
        raw[i] = 245;
        raw[i + 1] = 158;
        raw[i + 2] = 11;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

writeFileSync(join(root, "icon-192.png"), png(192));
writeFileSync(join(root, "icon-512.png"), png(512));
console.log("wrote PWA icons");

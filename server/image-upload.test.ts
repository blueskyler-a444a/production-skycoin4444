import { describe, expect, it } from "vitest";
import { detectMediaType, prepareUploadedMedia, stripJpegExif, stripPngExif } from "./image-process";
import { parseMultipart } from "./_core/multipart";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function jpegWithExif(): Buffer {
  // Minimal JPEG SOI + APP1 Exif + SOS/EOI-ish payload.
  const soi = Buffer.from([0xff, 0xd8]);
  const exifBody = Buffer.from("Exif\0\0GPSLatitude");
  const app1 = Buffer.alloc(4 + exifBody.length);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  app1.writeUInt16BE(exifBody.length + 2, 2);
  exifBody.copy(app1, 4);
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x00, 0xff, 0xd9]);
  return Buffer.concat([soi, app1, sos]);
}

describe("image upload processing", () => {
  it("detects PNG magic bytes even when the declared type is empty", () => {
    expect(detectMediaType(PNG_1X1)).toEqual({ mime: "image/png", kind: "image" });
    const prepared = prepareUploadedMedia(PNG_1X1, "", "photo");
    expect(prepared.mime).toBe("image/png");
    expect(prepared.ext).toBe("png");
  });

  it("strips JPEG APP1 EXIF/GPS segments", () => {
    const original = jpegWithExif();
    expect(original.includes(Buffer.from("GPSLatitude"))).toBe(true);
    const stripped = stripJpegExif(original);
    expect(stripped.includes(Buffer.from("GPSLatitude"))).toBe(false);
    expect(stripped[0]).toBe(0xff);
    expect(stripped[1]).toBe(0xd8);
  });

  it("rejects HEIC payloads with a clear error", () => {
    const heic = Buffer.alloc(16);
    heic.write("xxxxftypheic", 0, "ascii");
    expect(() => prepareUploadedMedia(heic, "image/heic", "IMG_0001.HEIC")).toThrow(/HEIC/);
  });

  it("rejects non-image bytes", () => {
    expect(() => prepareUploadedMedia(Buffer.from("not-an-image"), "image/jpeg", "x.jpg")).toThrow(/supported image type|Unsupported/);
  });

  it("parses a multipart file field", () => {
    const boundary = "----SkyBound";
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="tiny.png"\r\nContent-Type: image/png\r\n\r\n`),
      PNG_1X1,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);
    const parsed = parseMultipart(body, `multipart/form-data; boundary=${boundary}`);
    expect(parsed.files).toHaveLength(1);
    expect(parsed.files[0]?.filename).toBe("tiny.png");
    expect(parsed.files[0]?.buffer.equals(PNG_1X1)).toBe(true);
  });

  it("leaves PNG signature intact after optional metadata strip", () => {
    const stripped = stripPngExif(PNG_1X1);
    expect(stripped.subarray(0, 8).equals(PNG_1X1.subarray(0, 8))).toBe(true);
  });
});

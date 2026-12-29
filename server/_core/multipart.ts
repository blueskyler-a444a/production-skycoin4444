export type MultipartFile = {
  fieldName: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
};

export function parseMultipart(buffer: Buffer, contentType: string): { fields: Record<string, string>; files: MultipartFile[] } {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  const boundary = (match?.[1] || match?.[2] || "").trim();
  if (!boundary) throw new Error("Missing multipart boundary");
  const delim = Buffer.from(`--${boundary}`);
  const fields: Record<string, string> = {};
  const files: MultipartFile[] = [];

  let start = buffer.indexOf(delim);
  while (start !== -1) {
    const after = start + delim.length;
    if (buffer[after] === 0x2d && buffer[after + 1] === 0x2d) break;
    const partStart = buffer[after] === 0x0d && buffer[after + 1] === 0x0a ? after + 2 : after;
    const next = buffer.indexOf(delim, partStart);
    if (next === -1) break;
    let part = buffer.subarray(partStart, next);
    if (part.length >= 2 && part[part.length - 2] === 0x0d && part[part.length - 1] === 0x0a) {
      part = part.subarray(0, part.length - 2);
    }
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd !== -1) {
      const headerText = part.subarray(0, headerEnd).toString("utf8");
      const body = part.subarray(headerEnd + 4);
      const nameMatch = /name="([^"]+)"/i.exec(headerText);
      const fileMatch = /filename="([^"]*)"/i.exec(headerText);
      const typeMatch = /content-type:\s*([^\r\n]+)/i.exec(headerText);
      const fieldName = nameMatch?.[1] || "file";
      if (fileMatch) {
        files.push({
          fieldName,
          filename: fileMatch[1] || "upload.bin",
          mimeType: (typeMatch?.[1] || "application/octet-stream").trim(),
          buffer: Buffer.from(body),
        });
      } else {
        fields[fieldName] = body.toString("utf8");
      }
    }
    start = next;
  }

  return { fields, files };
}

import { getSkycoinOriginal } from "@shared/skycoin-originals";
import { getOriginalMarkdown, listOriginalSourceFiles } from "./originals-content";
import { buildStoreZip, renderTextPdf } from "./pdf-zip";
import { storePublicBytes } from "./product-media";

const cache = new Map<string, Buffer>();

export async function buildOriginalFile(sku: string, fileName: string): Promise<{ body: Buffer; mime: string }> {
  const product = getSkycoinOriginal(sku);
  if (!product) throw new Error("Unknown original");
  const cacheKey = `${sku}:${fileName}`;
  const cached = cache.get(cacheKey);
  const markdown = getOriginalMarkdown(sku);
  if (!markdown) throw new Error("Original content is missing");

  if (fileName.endsWith(".md")) {
    const body = cached ?? Buffer.from(markdown, "utf8");
    cache.set(cacheKey, body);
    return { body, mime: "text/markdown; charset=utf-8" };
  }
  if (fileName.endsWith(".pdf")) {
    const body = cached ?? renderTextPdf(product.title, markdown);
    cache.set(cacheKey, body);
    return { body, mime: "application/pdf" };
  }
  if (fileName.endsWith(".zip")) {
    if (cached) return { body: cached, mime: "application/zip" };
    const sources = listOriginalSourceFiles(product);
    const pdf = renderTextPdf(product.title, markdown);
    const zip = buildStoreZip([
      { name: fileName.replace(/\.zip$/, ".pdf"), data: pdf },
      { name: fileName.replace(/\.zip$/, ".md"), data: Buffer.from(markdown, "utf8") },
      ...sources.map((file) => ({ name: file.name, data: Buffer.from(file.body, "utf8") })),
    ]);
    cache.set(cacheKey, zip);
    return { body: zip, mime: "application/zip" };
  }
  throw new Error("Unsupported original file");
}

export async function persistOriginalFilesToStorage(sku: string) {
  const product = getSkycoinOriginal(sku);
  if (!product) return [];
  const stored = [];
  for (const file of product.files) {
    const built = await buildOriginalFile(sku, file.name);
    const url = await storePublicBytes(`originals/${sku}/${file.name}`, built.body, built.mime);
    stored.push({ ...file, url });
  }
  return stored;
}

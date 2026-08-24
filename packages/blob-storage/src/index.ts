import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const STORAGE_DIR = path.resolve(PACKAGE_ROOT, "data", "blob_storage");

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
  "application/json": "json",
  "application/zip": "zip",
  "text/plain": "txt",
  "text/html": "html",
  "text/csv": "csv",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "video/mp4": "mp4",
};

function extForMime(mimeType: string): string {
  const known = MIME_TO_EXT[mimeType.toLowerCase()];
  if (known) return known;
  // Fall back to the subtype (e.g. "application/octet-stream" → "octet-stream")
  const subtype = mimeType.split("/")[1] ?? "bin";
  return subtype.replace(/[^a-z0-9]/gi, "");
}

async function ensureStorageDir(): Promise<void> {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
}

class BlobStorage {
  async put(blob: Buffer, mimeType: string): Promise<string> {
    await ensureStorageDir();
    const id = crypto.randomUUID();
    const ext = extForMime(mimeType);
    await fs.writeFile(path.join(STORAGE_DIR, `${id}.${ext}`), blob);
    return id;
  }

  async get(id: string): Promise<{ data: Buffer; mimeType: string }> {
    await ensureStorageDir();
    const files = await fs.readdir(STORAGE_DIR);
    const match = files.find((f) => f.startsWith(`${id}.`));
    if (!match) throw new Error(`Blob not found: ${id}`);

    const ext = path.extname(match).slice(1).toLowerCase();
    const mimeType =
      Object.entries(MIME_TO_EXT).find(([, e]) => e === ext)?.[0] ??
      `application/octet-stream`;

    const data = await fs.readFile(path.join(STORAGE_DIR, match));
    return { data, mimeType };
  }
}

const blobStorage = new BlobStorage();

export default blobStorage;

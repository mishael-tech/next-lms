import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { nanoid } from "nanoid";
import { env } from "@/server/env";

const SAFE_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);

export async function saveUpload(file: File) {
  if (!SAFE_IMAGE_TYPES.has(file.type)) {
    throw new Error("Unsupported file type.");
  }
  if (file.size > env.MAX_UPLOAD_BYTES) {
    throw new Error("File too large.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";

  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), env.UPLOAD_DIR);
  await mkdir(dir, { recursive: true });

  const filename = `${Date.now()}-${nanoid(10)}.${ext}`;
  const abs = path.join(dir, filename);
  await writeFile(abs, bytes);

  const publicPrefix = "public/";
  const urlBase = env.UPLOAD_DIR.startsWith(publicPrefix)
    ? `/${env.UPLOAD_DIR.slice(publicPrefix.length)}`
    : `/${env.UPLOAD_DIR}`;

  return { relativePath: `${env.UPLOAD_DIR}/${filename}`, urlPath: `${urlBase}/${filename}` };
}


export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // stays under typical serverless request limits

export type AllowedType = { mime: "application/pdf" | "image/jpeg" | "image/png"; ext: string };

/** Identify a file by its leading bytes. The client-supplied MIME type / extension is never trusted. */
export function detectFileType(b: Uint8Array): AllowedType | null {
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return { mime: "application/pdf", ext: "pdf" };
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { mime: "image/png", ext: "png" };
  return null;
}

/** Safe display/download filename: no paths, no control or header-breaking characters. */
export function safeFilename(name: string, ext: string): string {
  const base = name.replace(/^.*[\\/]/, "").replace(/\.[^.]*$/, "").replace(/[^\w\- ]+/g, "").trim().slice(0, 80);
  return `${base || "document"}.${ext}`;
}

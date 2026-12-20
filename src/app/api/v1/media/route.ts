import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { getStaff } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { detectFileType, safeFilename } from "@/lib/files";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const MAX = 3 * 1024 * 1024;
const deny = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

/** Staff-only image upload (JPG/PNG, max 3 MB). Returns the public URL to store on a package or post. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, success: false, message: "Forbidden." }, { status: 403 });
  const staff = await getStaff("cms", "manage");
  if (!staff) return deny("Unauthorised.", 401);
  if (!(await checkRateLimit(`media:${staff.id}`, 60, 60 * 60 * 1000))) return deny("Too many uploads.", 429);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return deny("Choose an image.", 400);
  if (file.size > MAX) return deny("Image is too large (max 3 MB).", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectFileType(bytes);
  if (!type || type.mime === "application/pdf") return deny("Only JPG or PNG images are accepted.", 415);
  const m = await prisma.media.create({ data: { filename: safeFilename(file.name, type.ext), mimeType: type.mime, size: bytes.length, data: Buffer.from(bytes) }, select: { id: true } });
  await audit(staff, "media.upload", "Media", m.id);
  return NextResponse.json({ success: true, data: { url: `/api/media/${m.id}` } }, { status: 201 });
}

import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { getStaff } from "@/lib/admin-guard";
import { audit } from "@/lib/audit";
import { getPortal } from "@/lib/customer-portal";
import { MAX_UPLOAD_BYTES, detectFileType, safeFilename } from "@/lib/files";
import { checkRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const deny = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

/** Upload a document to a visa application: staff (visa manage) or the application's own customer. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, success: false, message: "Forbidden." }, { status: 403 });
  const { id } = await params;
  const staff = await getStaff("visa", "manage");
  const portal = staff ? null : await getPortal();
  const customer = portal?.status === "ok" ? portal : null;
  if (!staff && !customer) return deny("Unauthorised.", 401);
  const actor = staff ?? customer!.user;

  if (!(await checkRateLimit(`doc-upload:${actor.id}`, 30, 60 * 60 * 1000))) return deny("Too many uploads. Try again later.", 429);
  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > MAX_UPLOAD_BYTES + 64 * 1024) return deny("File is too large (max 4 MB).", 413);

  // Customers can only touch their own application; the same 404 hides other people's ids.
  const app = await prisma.visaApplication.findFirst({ where: { id, ...(customer ? { customerId: customer.customer.id } : {}) } });
  if (!app) return deny("Application not found.", 404);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return deny("Choose a file to upload.", 400);
  if (file.size > MAX_UPLOAD_BYTES) return deny("File is too large (max 4 MB).", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectFileType(bytes);
  if (!type) return deny("Only PDF, JPG or PNG files are accepted.", 415);
  if ((await prisma.document.count({ where: { visaApplicationId: app.id } })) >= 20) return deny("This application already has the maximum number of documents.", 400);

  const doc = await prisma.document.create({
    data: { visaApplicationId: app.id, filename: safeFilename(file.name, type.ext), mimeType: type.mime, size: bytes.length, data: Buffer.from(bytes), uploadedById: actor.id, uploadedByCustomer: !staff },
    select: { id: true },
  });
  await audit(actor, "document.upload", "VisaApplication", app.id, { documentId: doc.id, size: bytes.length });
  return NextResponse.json({ success: true, message: "Uploaded.", data: { id: doc.id } }, { status: 201 });
}

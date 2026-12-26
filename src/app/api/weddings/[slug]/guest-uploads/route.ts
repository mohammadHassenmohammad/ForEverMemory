import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getStudioSession } from "@/lib/auth";
import { getWeddingBySlug, mutateDatabase } from "@/lib/store";
import { ALLOWED_IMAGE_MIME, MAX_IMAGE_SIZE_BYTES } from "@/lib/validation";
import type { GuestUploadItem, ModerationStatus } from "@/lib/types";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) {
    return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
  }
  const session = await getStudioSession();
  const uploads = session
    ? wedding.guestUploads
    : wedding.guestUploads.filter((u) => u.status === "approved");
  return NextResponse.json({ uploads });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  try {
    const formData = await request.formData();
    const guestName = String(formData.get("guestName") || "").trim();
    const caption = String(formData.get("caption") || "").trim();
    const eventSlug = String(formData.get("eventSlug") || "wedding-ceremony");
    const file = formData.get("file");

    if (!guestName || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please include your name and a photograph." },
        { status: 400 }
      );
    }
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are accepted." },
        { status: 400 }
      );
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Photograph must be under 12MB." },
        { status: 400 }
      );
    }

    const ext =
      file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const filename = `guest-${slug}-${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.writeFile(path.join(UPLOAD_DIR, filename), Buffer.from(await file.arrayBuffer()));
    } catch {
      return NextResponse.json(
        { error: "Uploads are disabled in demo hosting mode. Connect Cloudflare R2 to accept guest photos." },
        { status: 503 }
      );
    }

    const created = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding || !wedding.settings.allowGuestUploads) return null;

      const item: GuestUploadItem = {
        id: `gu-${crypto.randomUUID().slice(0, 8)}`,
        weddingId: wedding.id,
        eventSlug,
        guestName: guestName.slice(0, 80),
        caption: caption.slice(0, 240),
        imageUrl: `/uploads/${filename}`,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      wedding.guestUploads.unshift(item);
      return item;
    });

    if (!created) {
      return NextResponse.json({ error: "Guest uploads are disabled." }, { status: 404 });
    }
    return NextResponse.json({ upload: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not upload guest memory." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getStudioSession();
  if (!session || session.role === "viewer") {
    return NextResponse.json({ error: "Studio authentication required." }, { status: 401 });
  }
  const { slug } = await context.params;
  const body = (await request.json()) as { uploadId: string; status: ModerationStatus };

  const updated = await mutateDatabase((db) => {
    const wedding = db.weddings.find((w) => w.slug === slug);
    if (!wedding) return null;
    const item = wedding.guestUploads.find((u) => u.id === body.uploadId);
    if (!item) return null;
    item.status = body.status;
    return item;
  });

  if (!updated) {
    return NextResponse.json({ error: "Guest upload not found." }, { status: 404 });
  }
  return NextResponse.json({ upload: updated });
}


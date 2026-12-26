import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getStudioSession } from "@/lib/auth";
import { mutateDatabase } from "@/lib/store";
import { ALLOWED_IMAGE_MIME, MAX_IMAGE_SIZE_BYTES } from "@/lib/validation";
import type { PhotoItem } from "@/lib/types";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getStudioSession();
  if (!session || session.role === "viewer") {
    return NextResponse.json({ error: "Studio authentication required." }, { status: 401 });
  }

  const { slug } = await context.params;
  try {
    const contentType = request.headers.get("content-type") || "";

    // Support both multipart file uploads and JSON URL entries
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const eventId = String(formData.get("eventId") || "");
      const files = formData.getAll("files").filter((f): f is File => f instanceof File);

      if (!eventId || files.length === 0) {
        return NextResponse.json(
          { error: "Select an event and at least one photograph." },
          { status: 400 }
        );
      }

      try {
        await fs.mkdir(UPLOAD_DIR, { recursive: true });
      } catch {
        return NextResponse.json(
          { error: "Direct file uploads are disabled in demo hosting mode. Connect Cloudflare R2 for live storage." },
          { status: 503 }
        );
      }
      const uploadedPhotos: PhotoItem[] = [];
      const errors: string[] = [];

      const created = await mutateDatabase(async (db) => {
        const wedding = db.weddings.find((w) => w.slug === slug);
        if (!wedding) return null;
        const ev = wedding.events.find((e) => e.id === eventId || e.slug === eventId);
        if (!ev) return null;

        for (const file of files) {
          if (!ALLOWED_IMAGE_MIME.has(file.type)) {
            errors.push(`${file.name}: Unsupported type (${file.type}). Use JPG, PNG, or WebP.`);
            continue;
          }
          if (file.size > MAX_IMAGE_SIZE_BYTES) {
            errors.push(`${file.name}: Exceeds 12MB upload limit.`);
            continue;
          }

          const ext =
            file.type === "image/png"
              ? "png"
              : file.type === "image/webp"
              ? "webp"
              : "jpg";
          const safeName = `${slug}-${ev.slug}-${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
          const bytes = Buffer.from(await file.arrayBuffer());
          await fs.writeFile(path.join(UPLOAD_DIR, safeName), bytes);

          const baseTitle = file.name
            .replace(/\.[^.]+$/, "")
            .replace(/[-_]+/g, " ")
            .trim();

          const photo: PhotoItem = {
            id: `pho-${crypto.randomUUID().slice(0, 8)}`,
            weddingId: wedding.id,
            eventId: ev.id,
            eventSlug: ev.slug,
            url: `/uploads/${safeName}`,
            thumbnailUrl: `/uploads/${safeName}`,
            title: baseTitle || `${ev.name} Moment`,
            caption: `Captured during ${ev.name} at ${ev.venue || wedding.venue}.`,
            photographer: "Studio Atelier Team",
            camera: "Leica SL3 · 50mm Summilux",
            takenAt: ev.date,
            width: 1600,
            height: 1067,
            aspect: "landscape",
            order: wedding.photos.filter((p) => p.eventId === ev.id).length + 1,
            tags: [ev.name],
          };

          wedding.photos.push(photo);
          uploadedPhotos.push(photo);
        }

        wedding.updatedAt = new Date().toISOString();
        return { uploadedPhotos, errors };
      });

      if (!created) {
        return NextResponse.json({ error: "Wedding or event not found." }, { status: 404 });
      }
      return NextResponse.json(created, { status: 201 });
    }

    const body = (await request.json()) as {
      eventId: string;
      url: string;
      title?: string;
      caption?: string;
      aspect?: PhotoItem["aspect"];
    };
    const photo = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding) return null;
      const ev = wedding.events.find((e) => e.id === body.eventId || e.slug === body.eventId);
      if (!ev) return null;

      const item: PhotoItem = {
        id: `pho-${crypto.randomUUID().slice(0, 8)}`,
        weddingId: wedding.id,
        eventId: ev.id,
        eventSlug: ev.slug,
        url: body.url,
        title: body.title || `${ev.name} Frame`,
        caption: body.caption || "",
        photographer: "Studio Atelier",
        width: 1600,
        height: 1067,
        aspect: body.aspect || "landscape",
        order: wedding.photos.filter((p) => p.eventId === ev.id).length + 1,
      };
      wedding.photos.push(item);
      wedding.updatedAt = new Date().toISOString();
      return item;
    });

    if (!photo) {
      return NextResponse.json({ error: "Wedding or event not found." }, { status: 404 });
    }
    return NextResponse.json({ photo }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Photo upload failed." }, { status: 500 });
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
  try {
    const body = (await request.json()) as {
      photoId?: string;
      orderedIds?: string[];
      featured?: boolean;
      title?: string;
    };

    const ok = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding) return false;

      if (body.orderedIds?.length) {
        body.orderedIds.forEach((id, idx) => {
          const p = wedding.photos.find((item) => item.id === id);
          if (p) p.order = idx + 1;
        });
        wedding.photos.sort((a, b) => a.order - b.order);
        return true;
      }

      if (body.photoId) {
        const p = wedding.photos.find((item) => item.id === body.photoId);
        if (!p) return false;
        if (body.featured !== undefined) p.featured = body.featured;
        if (body.title !== undefined) p.title = body.title;
        return true;
      }
      return false;
    });

    if (!ok) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }
    return NextResponse.json({ updated: true });
  } catch {
    return NextResponse.json({ error: "Reorder failed." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getStudioSession();
  if (!session || session.role === "viewer") {
    return NextResponse.json({ error: "Studio authentication required." }, { status: 401 });
  }
  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const photoId = searchParams.get("photoId");

  const removed = await mutateDatabase((db) => {
    const wedding = db.weddings.find((w) => w.slug === slug);
    if (!wedding) return false;
    const before = wedding.photos.length;
    wedding.photos = wedding.photos.filter((p) => p.id !== photoId);
    return wedding.photos.length < before;
  });

  if (!removed) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}


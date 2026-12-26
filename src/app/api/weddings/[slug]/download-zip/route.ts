import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { NextResponse } from "next/server";
import { getWeddingBySlug, mutateDatabase } from "@/lib/store";
import { slugify } from "@/lib/utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const eventSlug = searchParams.get("event");

  const wedding = await getWeddingBySlug(slug);
  if (!wedding) {
    return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
  }

  if (!wedding.settings.allowCollectionDownload) {
    return NextResponse.json(
      { error: "Collection downloads are disabled by the studio." },
      { status: 403 }
    );
  }

  const photos = eventSlug
    ? wedding.photos.filter((p) => p.eventSlug === eventSlug)
    : wedding.photos;

  const zip = new JSZip();
  const folder = zip.folder(slugify(eventSlug ? `${wedding.slug}-${eventSlug}` : wedding.slug));

  for (const photo of photos.slice(0, 60)) {
    try {
      if (photo.url.startsWith("/")) {
        let buffer: Uint8Array | null = null;
        try {
          const localPath = path.join(process.cwd(), "public", photo.url.replace(/^\/+/, ""));
          buffer = await fs.readFile(localPath);
        } catch {
          // Fallback for Cloudflare Workers where public assets are served via HTTP ASSETS binding
          const assetRes = await fetch(new URL(photo.url, request.url));
          if (assetRes.ok) buffer = new Uint8Array(await assetRes.arrayBuffer());
        }
        if (buffer) {
          const ext = path.extname(photo.url.split("?")[0]) || ".jpg";
          folder?.file(`${photo.order.toString().padStart(2, "0")}-${slugify(photo.title)}${ext}`, buffer);
        }
      }
    } catch {
      // Skip missing files gracefully
    }
  }

  folder?.file(
    "FOREVER-NOTES.txt",
    `${wedding.coupleDisplay}\n${wedding.displayDate} · ${wedding.venue}, ${wedding.location}\n\nCurated with FOREVER — Premium Digital Wedding Memories Platform.\n`
  );

  await mutateDatabase((db) => {
    const target = db.weddings.find((w) => w.slug === slug);
    if (target) target.analytics.downloads += 1;
  });

  const archive = await zip.generateAsync({ type: "uint8array" });
  const zipName = `${wedding.slug}${eventSlug ? `-${eventSlug}` : ""}-memories.zip`;

  return new NextResponse(Buffer.from(archive), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${zipName}"`,
      "Cache-Control": "no-store",
    },
  });
}


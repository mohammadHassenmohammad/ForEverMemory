import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { NextResponse } from "next/server";
import { getStudioSession, hasAccessCookie } from "@/lib/auth";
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

  const session = await getStudioSession();
  const isStudioMember = Boolean(session);

  if (!wedding.published && !isStudioMember) {
    return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
  }

  // Enforce private wedding access cookie
  if (!isStudioMember && wedding.privacyMode === "private") {
    const weddingUnlocked = await hasAccessCookie(`wedding_${wedding.slug}`);
    if (!weddingUnlocked) {
      return NextResponse.json(
        { error: "Passphrase required to download this private wedding archive." },
        { status: 401 }
      );
    }
  }

  if (!wedding.settings.allowCollectionDownload && !isStudioMember) {
    return NextResponse.json(
      { error: "Collection downloads are disabled by the studio." },
      { status: 403 }
    );
  }

  let photos = wedding.photos;

  if (eventSlug) {
    const targetEvent = wedding.events.find((e) => e.slug === eventSlug);
    if (!targetEvent) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (!isStudioMember && targetEvent.privacyMode === "private") {
      const unlocked = await hasAccessCookie(`event_${wedding.slug}_${targetEvent.slug}`);
      if (!unlocked) {
        return NextResponse.json(
          { error: "Passphrase required to download this private event gallery." },
          { status: 401 }
        );
      }
    }
    if (!isStudioMember && !targetEvent.allowDownloads) {
      return NextResponse.json(
        { error: "Downloads are disabled for this event." },
        { status: 403 }
      );
    }
    photos = wedding.photos.filter((p) => p.eventSlug === eventSlug);
  } else if (!isStudioMember) {
    // Exclude locked private events from full-wedding ZIP unless unlocked
    const allowedEventSlugs = new Set<string>();
    for (const ev of wedding.events) {
      if (!ev.allowDownloads) continue;
      if (ev.privacyMode !== "private") {
        allowedEventSlugs.add(ev.slug);
      } else if (await hasAccessCookie(`event_${wedding.slug}_${ev.slug}`)) {
        allowedEventSlugs.add(ev.slug);
      }
    }
    photos = wedding.photos.filter((p) => allowedEventSlugs.has(p.eventSlug));
  }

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
    "FOREVERMEMORY-NOTES.txt",
    `${wedding.coupleDisplay}\n${wedding.displayDate} · ${wedding.venue}, ${wedding.location}\n\nCurated with ForEverMemory — Digital Wedding Memories Platform.\n`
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

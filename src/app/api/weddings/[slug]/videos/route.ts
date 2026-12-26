import { NextResponse } from "next/server";
import { getStudioSession } from "@/lib/auth";
import { mutateDatabase } from "@/lib/store";
import { formatDuration, sanitizeExternalUrl } from "@/lib/utils";
import type { VideoItem } from "@/lib/types";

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
    const body = (await request.json()) as {
      title: string;
      subtitle?: string;
      description?: string;
      durationSec?: number;
      posterUrl: string;
      videoUrl?: string;
      eventSlug?: string;
      quality?: string;
    };

    if (!body.title?.trim() || !body.posterUrl?.trim()) {
      return NextResponse.json(
        { error: "Title and poster image are required." },
        { status: 400 }
      );
    }

    const safeVideoUrl = body.videoUrl ? sanitizeExternalUrl(body.videoUrl) : undefined;
    const durationSec = Math.max(10, Number(body.durationSec) || 180);

    const video = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding) return null;

      const item: VideoItem = {
        id: `vid-${crypto.randomUUID().slice(0, 8)}`,
        weddingId: wedding.id,
        eventSlug: body.eventSlug || undefined,
        title: body.title.trim(),
        subtitle: (body.subtitle || "Wedding Film").trim(),
        description: (body.description || "A bespoke cinematic film cut by our editorial team.").trim(),
        durationSec,
        durationLabel: formatDuration(durationSec),
        posterUrl: body.posterUrl.trim(),
        videoUrl: safeVideoUrl || undefined,
        reelFrames: [
          body.posterUrl.trim(),
          "/images/wedding/hero-palace.jpg",
          "/images/wedding/ceremony-1.jpg",
          "/images/wedding/reception-1.jpg",
        ],
        chapters: [{ label: "Opening", timeSec: 0 }],
        quality: body.quality || "4K HDR",
        order: wedding.videos.length + 1,
      };
      wedding.videos.push(item);
      wedding.updatedAt = new Date().toISOString();
      return item;
    });

    if (!video) {
      return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
    }
    return NextResponse.json({ video }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to add film." }, { status: 500 });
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
  const videoId = searchParams.get("videoId");

  const ok = await mutateDatabase((db) => {
    const wedding = db.weddings.find((w) => w.slug === slug);
    if (!wedding) return false;
    const before = wedding.videos.length;
    wedding.videos = wedding.videos.filter((v) => v.id !== videoId);
    return wedding.videos.length < before;
  });

  if (!ok) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}


import { NextResponse } from "next/server";
import { getStudioSession } from "@/lib/auth";
import { mutateDatabase } from "@/lib/store";
import { createEventSchema } from "@/lib/validation";
import { formatDateLong, slugify } from "@/lib/utils";
import type { WeddingEvent } from "@/lib/types";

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
    const raw = await request.json();
    const parsed = createEventSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const result = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding) return null;

      let eventSlug = slugify(input.slug || input.name) || `event-${Date.now()}`;
      let suffix = 2;
      while (wedding.events.some((e) => e.slug === eventSlug)) {
        eventSlug = `${slugify(input.name)}-${suffix++}`;
      }

      const newEvent: WeddingEvent = {
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        weddingId: wedding.id,
        slug: eventSlug,
        name: input.name,
        subtitle: input.subtitle,
        date: input.date,
        displayDate: input.displayDate || formatDateLong(input.date),
        time: input.time,
        venue: input.venue || wedding.venue,
        description: input.description,
        coverImage: input.coverImage,
        accentColor: input.accentColor,
        layout: input.layout,
        enabled: input.enabled,
        order: wedding.events.length + 1,
        privacyMode: input.privacyMode,
        password: input.password || undefined,
        allowDownloads: input.allowDownloads,
      };

      wedding.events.push(newEvent);
      wedding.updatedAt = new Date().toISOString();
      return newEvent;
    });

    if (!result) {
      return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
    }
    return NextResponse.json({ event: result }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create event." }, { status: 500 });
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
    const body = (await request.json()) as Partial<WeddingEvent> & { eventId: string };
    const updated = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding) return null;
      const ev = wedding.events.find((e) => e.id === body.eventId);
      if (!ev) return null;
      if (body.name !== undefined) ev.name = body.name;
      if (body.subtitle !== undefined) ev.subtitle = body.subtitle;
      if (body.description !== undefined) ev.description = body.description;
      if (body.enabled !== undefined) ev.enabled = body.enabled;
      if (body.allowDownloads !== undefined) ev.allowDownloads = body.allowDownloads;
      if (body.privacyMode !== undefined) ev.privacyMode = body.privacyMode;
      if (body.accentColor !== undefined) ev.accentColor = body.accentColor;
      if (body.layout !== undefined) ev.layout = body.layout;
      if (body.password !== undefined) ev.password = body.password || undefined;
      if (body.order !== undefined) ev.order = body.order;
      wedding.updatedAt = new Date().toISOString();
      return ev;
    });

    if (!updated) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    return NextResponse.json({ event: updated });
  } catch {
    return NextResponse.json({ error: "Could not update event." }, { status: 500 });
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
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");
  const { slug } = await context.params;

  const ok = await mutateDatabase((db) => {
    const wedding = db.weddings.find((w) => w.slug === slug);
    if (!wedding) return false;
    const before = wedding.events.length;
    wedding.events = wedding.events.filter((e) => e.id !== eventId);
    wedding.photos = wedding.photos.filter((p) => p.eventId !== eventId);
    return wedding.events.length < before;
  });

  if (!ok) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}


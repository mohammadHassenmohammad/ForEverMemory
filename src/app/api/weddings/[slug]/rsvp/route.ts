import { NextResponse } from "next/server";
import { getWeddingBySlug, mutateDatabase } from "@/lib/store";
import type { RsvpEntry, SongRequestItem } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) {
    return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
  }
  return NextResponse.json({
    rsvpCount: (wedding.rsvps ?? []).filter((r) => r.attending === "yes").length,
    totalGuests: (wedding.rsvps ?? [])
      .filter((r) => r.attending === "yes")
      .reduce((sum, r) => sum + r.guestsCount, 0),
    songRequests: wedding.songRequests ?? [],
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  try {
    const body = (await request.json()) as {
      action: "rsvp" | "song" | "vote";
      name?: string;
      email?: string;
      attending?: "yes" | "no";
      guestsCount?: number;
      dietary?: string;
      events?: string[];
      note?: string;
      songTitle?: string;
      artist?: string;
      songId?: string;
    };

    if (body.action === "rsvp") {
      if (!body.name?.trim()) {
        return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
      }
      const saved = await mutateDatabase((db) => {
        const w = db.weddings.find((item) => item.slug === slug);
        if (!w) return null;
        if (!w.rsvps) w.rsvps = [];
        const entry: RsvpEntry = {
          id: `rsvp-${crypto.randomUUID().slice(0, 8)}`,
          name: body.name!.trim().slice(0, 80),
          email: body.email?.trim().slice(0, 120),
          attending: body.attending === "no" ? "no" : "yes",
          guestsCount: Math.max(1, Math.min(12, Number(body.guestsCount) || 1)),
          dietary: (body.dietary || "Vegetarian").slice(0, 60),
          events: Array.isArray(body.events) ? body.events.slice(0, 10) : [],
          note: body.note?.trim().slice(0, 240),
          createdAt: new Date().toISOString(),
        };
        w.rsvps.unshift(entry);
        return entry;
      });
      if (!saved) return NextResponse.json({ error: "Not found." }, { status: 404 });
      return NextResponse.json({ rsvp: saved }, { status: 201 });
    }

    if (body.action === "song") {
      if (!body.songTitle?.trim() || !body.name?.trim()) {
        return NextResponse.json({ error: "Song title and your name are required." }, { status: 400 });
      }
      const song = await mutateDatabase((db) => {
        const w = db.weddings.find((item) => item.slug === slug);
        if (!w) return null;
        if (!w.songRequests) w.songRequests = [];
        const item: SongRequestItem = {
          id: `song-${crypto.randomUUID().slice(0, 8)}`,
          title: body.songTitle!.trim().slice(0, 90),
          artist: (body.artist?.trim() || "DJ Pick").slice(0, 70),
          requestedBy: body.name!.trim().slice(0, 50),
          votes: 1,
        };
        w.songRequests.unshift(item);
        return item;
      });
      if (!song) return NextResponse.json({ error: "Not found." }, { status: 404 });
      return NextResponse.json({ song }, { status: 201 });
    }

    if (body.action === "vote" && body.songId) {
      const songs = await mutateDatabase((db) => {
        const w = db.weddings.find((item) => item.slug === slug);
        if (!w || !w.songRequests) return null;
        const target = w.songRequests.find((s) => s.id === body.songId);
        if (target) target.votes += 1;
        w.songRequests.sort((a, b) => b.votes - a.votes);
        return w.songRequests;
      });
      if (!songs) return NextResponse.json({ error: "Not found." }, { status: 404 });
      return NextResponse.json({ songRequests: songs });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Request failed." }, { status: 500 });
  }
}


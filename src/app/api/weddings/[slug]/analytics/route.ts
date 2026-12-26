import { NextResponse } from "next/server";
import { mutateDatabase } from "@/lib/store";

type AnalyticsType = "visit" | "gallery_view" | "download" | "share" | "film_play" | "favorite";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  try {
    const body = (await request.json()) as { type: AnalyticsType; label?: string };
    const valid = new Set<AnalyticsType>([
      "visit",
      "gallery_view",
      "download",
      "share",
      "film_play",
      "favorite",
    ]);
    if (!valid.has(body.type)) {
      return NextResponse.json({ error: "Invalid event type." }, { status: 400 });
    }

    await mutateDatabase((db) => {
      const w = db.weddings.find((item) => item.slug === slug);
      if (!w) return;
      if (body.type === "visit") w.analytics.totalVisits += 1;
      if (body.type === "gallery_view") w.analytics.galleryViews += 1;
      if (body.type === "download") w.analytics.downloads += 1;
      if (body.type === "share") w.analytics.shares += 1;
      if (body.type === "film_play") w.analytics.filmPlays += 1;
      if (body.type === "favorite") w.analytics.favorites += 1;

      w.analytics.recentEvents.unshift({
        type: body.type,
        label: (body.label || body.type).slice(0, 100),
        timestamp: new Date().toISOString(),
      });
      w.analytics.recentEvents = w.analytics.recentEvents.slice(0, 25);
    });

    return NextResponse.json({ recorded: true });
  } catch {
    return NextResponse.json({ recorded: false }, { status: 200 });
  }
}


import { NextResponse } from "next/server";
import { grantAccessCookie, safeComparePassword } from "@/lib/auth";
import { getWeddingBySlug } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) {
    return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
  }

  try {
    const body = (await request.json()) as { password?: string; eventSlug?: string };
    const password = (body.password || "").trim();

    if (body.eventSlug) {
      const ev = wedding.events.find((e) => e.slug === body.eventSlug);
      if (!ev) {
        return NextResponse.json({ error: "Event not found." }, { status: 404 });
      }
      if (!safeComparePassword(password, ev.password)) {
        return NextResponse.json({ error: "Incorrect event passphrase." }, { status: 401 });
      }
      await grantAccessCookie(`event_${wedding.slug}_${ev.slug}`);
      return NextResponse.json({ unlocked: true, scope: "event" });
    }

    if (!safeComparePassword(password, wedding.password)) {
      return NextResponse.json({ error: "Incorrect wedding passphrase." }, { status: 401 });
    }

    await grantAccessCookie(`wedding_${wedding.slug}`);
    return NextResponse.json({ unlocked: true, scope: "wedding" });
  } catch {
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}


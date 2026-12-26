import { NextResponse } from "next/server";
import { getStudioSession } from "@/lib/auth";
import { getWeddingBySlug, mutateDatabase } from "@/lib/store";
import { guestbookSchema } from "@/lib/validation";
import type { GuestbookEntry } from "@/lib/types";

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
  const entries = session
    ? wedding.guestbook
    : wedding.guestbook.filter((g) => g.approved);
  return NextResponse.json({ entries });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  try {
    const raw = await request.json();
    const parsed = guestbookSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete your name and blessing message." },
        { status: 400 }
      );
    }

    const entry = await mutateDatabase((db) => {
      const wedding = db.weddings.find((w) => w.slug === slug);
      if (!wedding || !wedding.settings.allowGuestbook) return null;

      const created: GuestbookEntry = {
        id: `gb-${crypto.randomUUID().slice(0, 8)}`,
        weddingId: wedding.id,
        name: parsed.data.name,
        relation: parsed.data.relation,
        message: parsed.data.message,
        createdAt: new Date().toISOString(),
        approved: true,
      };
      wedding.guestbook.unshift(created);
      return created;
    });

    if (!entry) {
      return NextResponse.json({ error: "Guestbook unavailable." }, { status: 404 });
    }
    return NextResponse.json({ entry }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save wish." }, { status: 500 });
  }
}


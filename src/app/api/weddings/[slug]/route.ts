import { NextResponse } from "next/server";
import { getStudioSession, hasAccessCookie } from "@/lib/auth";
import { getWeddingBySlug, mutateDatabase, sanitizeWeddingForPublic } from "@/lib/store";
import { updateWeddingSchema } from "@/lib/validation";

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
  if (session) {
    return NextResponse.json({ wedding });
  }

  const unlocked =
    wedding.privacyMode !== "private" || (await hasAccessCookie(`wedding_${wedding.slug}`));
  if (!unlocked) {
    return NextResponse.json({
      locked: true,
      slug: wedding.slug,
      coupleDisplay: wedding.coupleDisplay,
      displayDate: wedding.displayDate,
      heroImage: wedding.heroImage,
    });
  }

  return NextResponse.json({ wedding: sanitizeWeddingForPublic(wedding) });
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
    const raw = await request.json();
    const parsed = updateWeddingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await mutateDatabase((db) => {
      const target = db.weddings.find((w) => w.slug === slug);
      if (!target) return null;

      const d = parsed.data;
      if (d.brideName !== undefined) target.brideName = d.brideName;
      if (d.groomName !== undefined) target.groomName = d.groomName;
      target.coupleDisplay = `${target.groomName} & ${target.brideName}`;
      target.monogram = `${target.groomName.charAt(0).toUpperCase()} & ${target.brideName.charAt(0).toUpperCase()}`;
      if (d.tagline !== undefined) target.tagline = d.tagline;
      if (d.description !== undefined) target.description = d.description;
      if (d.dateISO !== undefined) target.dateISO = d.dateISO;
      if (d.displayDate !== undefined) target.displayDate = d.displayDate;
      if (d.location !== undefined) target.location = d.location;
      if (d.venue !== undefined) target.venue = d.venue;
      if (d.heroImage !== undefined) target.heroImage = d.heroImage;
      if (d.published !== undefined) target.published = d.published;
      if (d.privacyMode !== undefined) target.privacyMode = d.privacyMode;
      if (d.password !== undefined) target.password = d.password || undefined;
      if (d.settings) {
        target.settings = { ...target.settings, ...d.settings };
      }
      target.updatedAt = new Date().toISOString();
      return target;
    });

    if (!updated) {
      return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
    }
    return NextResponse.json({ wedding: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update wedding." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getStudioSession();
  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Owner permission required." }, { status: 403 });
  }

  const { slug } = await context.params;
  const removed = await mutateDatabase((db) => {
    const idx = db.weddings.findIndex((w) => w.slug === slug);
    if (idx === -1) return false;
    db.weddings.splice(idx, 1);
    return true;
  });

  if (!removed) {
    return NextResponse.json({ error: "Wedding not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}


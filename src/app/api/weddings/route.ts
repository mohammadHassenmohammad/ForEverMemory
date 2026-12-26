import { NextResponse } from "next/server";
import { getStudioSession } from "@/lib/auth";
import { mutateDatabase, readDatabase, sanitizeWeddingForPublic } from "@/lib/store";
import { createWeddingSchema } from "@/lib/validation";
import { formatDateLong, slugify } from "@/lib/utils";
import type { WeddingRecord } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");
  const session = await getStudioSession();
  const db = await readDatabase();

  if (scope === "studio" && session) {
    return NextResponse.json({
      studios: db.studios,
      weddings: db.weddings,
      activeStudioId: session.studioId,
    });
  }

  return NextResponse.json({
    studios: db.studios,
    weddings: db.weddings
      .filter((w) => w.published && w.privacyMode !== "private")
      .map(sanitizeWeddingForPublic),
  });
}

export async function POST(request: Request) {
  const session = await getStudioSession();
  if (!session || session.role === "viewer") {
    return NextResponse.json({ error: "Studio authentication required." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = createWeddingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const baseSlug = slugify(input.slug || `${input.groomName}-weds-${input.brideName}`);

    const created = await mutateDatabase((db) => {
      let uniqueSlug = baseSlug || `wedding-${Date.now()}`;
      let suffix = 2;
      while (db.weddings.some((w) => w.slug === uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${suffix++}`;
      }

      const id = `wed-${crypto.randomUUID().slice(0, 8)}`;
      const monogram = `${input.groomName.charAt(0).toUpperCase()} & ${input.brideName.charAt(0).toUpperCase()}`;
      const displayDate = formatDateLong(input.dateISO);
      const heroImage = input.heroImage || "/images/wedding/hero-palace.jpg";
      const now = new Date().toISOString();

      const record: WeddingRecord = {
        id,
        studioId: input.studioId || session.studioId,
        slug: uniqueSlug,
        brideName: input.brideName,
        groomName: input.groomName,
        coupleDisplay: `${input.groomName} & ${input.brideName}`,
        monogram,
        tagline: input.tagline || "A timeless celebration of love, family, and forever.",
        description:
          input.description ||
          `Join us in celebrating the union of ${input.groomName} and ${input.brideName} in ${input.location}.`,
        invitationVerse: "Two souls, one timeless journey.",
        invitationMessage: `Together with their families, ${input.groomName} and ${input.brideName} joyfully invite you to relive every cherished moment of their wedding celebrations.`,
        hostsLine: "With the blessings of both families",
        dateISO: new Date(input.dateISO).toISOString(),
        displayDate,
        location: input.location,
        venue: input.venue,
        heroImage,
        heroPortraitImage: heroImage,
        published: true,
        privacyMode: input.privacyMode,
        password: input.password || undefined,
        settings: {
          allowDownloads: true,
          allowCollectionDownload: true,
          allowGuestUploads: true,
          allowGuestbook: true,
          enableMusic: true,
          enable3DEffects: true,
          showCountdown: true,
          showStudioBranding: true,
          template: input.template,
          accentColor: input.accentColor,
          secondaryColor: "#C89D99",
        },
        events: [
          {
            id: `evt-${crypto.randomUUID().slice(0, 8)}`,
            weddingId: id,
            slug: "wedding-ceremony",
            name: "Wedding Ceremony",
            subtitle: "The Sacred Vows",
            date: input.dateISO,
            displayDate,
            time: "5:00 PM onwards",
            venue: input.venue,
            description: "The centerpiece celebration uniting two hearts and two families.",
            coverImage: "/images/wedding/ceremony-1.jpg",
            accentColor: input.accentColor,
            layout: "editorial",
            enabled: true,
            order: 1,
            privacyMode: "public",
            allowDownloads: true,
          },
          {
            id: `evt-${crypto.randomUUID().slice(0, 8)}`,
            weddingId: id,
            slug: "reception",
            name: "Reception",
            subtitle: "An Evening Under Chandeliers",
            date: input.dateISO,
            displayDate,
            time: "8:00 PM onwards",
            venue: input.venue,
            description: "A black-tie evening of champagne toasts, music, and candlelight.",
            coverImage: "/images/wedding/reception-1.jpg",
            accentColor: "#9B7C47",
            layout: "masonry",
            enabled: true,
            order: 2,
            privacyMode: "public",
            allowDownloads: true,
          },
        ],
        photos: [],
        videos: [],
        story: [
          {
            id: `sty-${crypto.randomUUID().slice(0, 6)}`,
            eyebrow: "Chapter I",
            title: "Where Forever Began",
            date: "2024",
            location: input.location,
            body: `A chance conversation grew into effortless laughter, shared dreams, and the quiet certainty that home was wherever the other stood.`,
            imageUrl: "/images/wedding/story-met.jpg",
            imageAlt: `${input.groomName} and ${input.brideName} story`,
          },
        ],
        timeline: [
          {
            id: `tml-${crypto.randomUUID().slice(0, 6)}`,
            time: "5:00 PM",
            dateLabel: displayDate,
            title: "Wedding Ceremony",
            venue: input.venue,
            attire: "Traditional Formal",
            description: "Sacred rituals and vows surrounded by loved ones.",
            eventSlug: "wedding-ceremony",
          },
        ],
        guestbook: [],
        guestUploads: [],
        analytics: {
          totalVisits: 1,
          uniqueGuests: 1,
          galleryViews: 0,
          downloads: 0,
          shares: 0,
          favorites: 0,
          filmPlays: 0,
          recentEvents: [
            {
              type: "visit",
              label: "Wedding site created in Studio Dashboard",
              timestamp: now,
            },
          ],
        },
        createdAt: now,
        updatedAt: now,
      };

      db.weddings.unshift(record);
      return record;
    });

    return NextResponse.json({ wedding: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create wedding website." }, { status: 500 });
  }
}


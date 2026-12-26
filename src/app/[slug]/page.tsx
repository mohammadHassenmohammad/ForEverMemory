import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStudioSession, hasAccessCookie } from "@/lib/auth";
import { getAllStudios, getWeddingBySlug, sanitizeWeddingForPublic } from "@/lib/store";
import WeddingExperience from "@/components/wedding/WeddingExperience";
import PasswordGate from "@/components/wedding/PasswordGate";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const wedding = await getWeddingBySlug(slug);
  if (!wedding) {
    return { title: "Wedding Not Found" };
  }
  return {
    title: `${wedding.coupleDisplay} — ${wedding.displayDate}`,
    description: wedding.description,
    openGraph: {
      title: `${wedding.coupleDisplay} · Wedding Memories`,
      description: `${wedding.displayDate} · ${wedding.venue}, ${wedding.location}`,
      images: [{ url: wedding.heroImage, width: 1600, height: 900 }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${wedding.coupleDisplay} · Wedding Memories`,
      description: wedding.tagline,
      images: [wedding.heroImage],
    },
  };
}

export default async function WeddingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ event?: string }>;
}) {
  const { slug } = await params;
  const { event } = await searchParams;

  const wedding = await getWeddingBySlug(slug);
  if (!wedding) notFound();

  const session = await getStudioSession();
  const isStudioMember = Boolean(session);

  if (!wedding.published && !isStudioMember) {
    notFound();
  }

  // Private wedding password enforcement
  const weddingUnlocked =
    isStudioMember ||
    wedding.privacyMode !== "private" ||
    (await hasAccessCookie(`wedding_${wedding.slug}`));

  if (!weddingUnlocked) {
    return (
      <PasswordGate
        slug={wedding.slug}
        coupleDisplay={wedding.coupleDisplay}
        displayDate={wedding.displayDate}
        heroImage={wedding.heroImage}
      />
    );
  }

  const studios = await getAllStudios();
  const studio = studios.find((s) => s.id === wedding.studioId) ?? null;

  const unlockedEvents: string[] = [];
  for (const ev of wedding.events) {
    if (
      isStudioMember ||
      ev.privacyMode !== "private" ||
      (await hasAccessCookie(`event_${wedding.slug}_${ev.slug}`))
    ) {
      unlockedEvents.push(ev.slug);
    }
  }

  return (
    <WeddingExperience
      wedding={sanitizeWeddingForPublic(wedding)}
      studio={studio}
      initialEventSlug={event}
      initiallyUnlockedEvents={unlockedEvents}
    />
  );
}


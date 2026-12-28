"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Heart,
  Palette,
  ScanFace,
  Trash2,
  X,
} from "lucide-react";
import AmbientEditorialBackground from "@/components/ui/AmbientEditorialBackground";
import { BlurText } from "@/components/ui/EditorialMotion";
import { ArchitecturalOverlay } from "@/components/ui/MotionCards";
import type { GuestbookEntry, PhotoItem, Studio, WeddingRecord } from "@/lib/types";
import CinematicIntro from "@/components/wedding/CinematicIntro";
import WeddingNavbar from "@/components/wedding/WeddingNavbar";
import MemoryDeckShowcase from "@/components/wedding/MemoryDeckShowcase";
import EventExplorerGallery from "@/components/wedding/EventExplorerGallery";
import CinematicVideoSection from "@/components/wedding/CinematicVideoSection";
import ExhibitionPhotoWall from "@/components/wedding/ExhibitionPhotoWall";
import StoryAndTimeline from "@/components/wedding/StoryAndTimeline";
import GuestMemoriesSection from "@/components/wedding/GuestMemoriesSection";
import Lightbox from "@/components/wedding/Lightbox";
import ShareQrModal from "@/components/wedding/ShareQrModal";
import FindMyPhotosModal from "@/components/wedding/FindMyPhotosModal";
import { EditorialReveal, GoldRuleDraw, MaskedHeading } from "@/components/wedding/RevealFrame";

type PaletteId = "imperial" | "obsidian" | "emerald" | "burgundy";

const PALETTES: Array<{ id: PaletteId; name: string; swatch: string; bg: string }> = [
  { id: "imperial", name: "Editorial Ivory", swatch: "#B8935A", bg: "#FAF7F2" },
  { id: "burgundy", name: "Rose Velvet", swatch: "#6E3B46", bg: "#FAF6F3" },
  { id: "obsidian", name: "Cinema Dark", swatch: "#CFAF7A", bg: "#141110" },
  { id: "emerald", name: "Heritage Sage", swatch: "#1F4539", bg: "#F6F4EE" },
];

const CHAPTER_DOTS = [
  { id: "hero", label: "Cover" },
  { id: "deck", label: "Prints" },
  { id: "events", label: "Archive" },
  { id: "films", label: "Films" },
  { id: "story", label: "Story" },
  { id: "timeline", label: "Recap" },
  { id: "share-memories", label: "Wishes" },
];

const MemoMemoryDeck = memo(MemoryDeckShowcase);
const MemoEventGallery = memo(EventExplorerGallery);
const MemoVideoSection = memo(CinematicVideoSection);
const MemoExhibitionWall = memo(ExhibitionPhotoWall);
const MemoStoryTimeline = memo(StoryAndTimeline);
const MemoGuestMemories = memo(GuestMemoriesSection);

export default function WeddingExperience({
  wedding,
  studio,
  initialEventSlug,
  initiallyUnlockedEvents = [],
}: {
  wedding: WeddingRecord;
  studio?: Studio | null;
  initialEventSlug?: string;
  initiallyUnlockedEvents?: string[];
}) {
  const [entered, setEntered] = useState(true);
  const [showBackTop, setShowBackTop] = useState(false);
  const [palette, setPalette] = useState<PaletteId>("imperial");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [activeChapter, setActiveChapter] = useState("hero");
  const [activeEventSlug, setActiveEventSlug] = useState<string>(
    initialEventSlug && wedding.events.some((e) => e.slug === initialEventSlug)
      ? initialEventSlug
      : wedding.events.find((e) => e.enabled)?.slug || "wedding-ceremony"
  );
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [favoritesDrawerOpen, setFavoritesDrawerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [findMeOpen, setFindMeOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    photos: PhotoItem[];
    index: number | null;
  }>({ photos: [], index: null });
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>(wedding.guestbook);
  const [unlockedEvents, setUnlockedEvents] = useState<Set<string>>(
    new Set(initiallyUnlockedEvents)
  );
  const visitLoggedRef = useRef(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const favStorageKey = `forever_favs_${wedding.slug}`;
  const paletteStorageKey = `forever_palette_${wedding.slug}`;
  const introStorageKey = `forever_intro_day_${wedding.slug}`;

  const getLocalDayKey = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(favStorageKey);
      if (saved) {
        const arr = JSON.parse(saved) as string[];
        if (Array.isArray(arr)) setFavorites(new Set(arr));
      }
      const savedPal = window.localStorage.getItem(paletteStorageKey) as PaletteId | null;
      if (savedPal && PALETTES.some((p) => p.id === savedPal)) setPalette(savedPal);
    } catch {
      // ignore
    }
  }, [favStorageKey, paletteStorageKey]);

  // Show intro strictly once per device per calendar day (replays automatically the next day).
  useEffect(() => {
    try {
      const today = getLocalDayKey();
      const lastSeen = window.localStorage.getItem(introStorageKey);
      if (lastSeen !== today) {
        setEntered(false);
      }
    } catch {
      setEntered(false);
    }
  }, [introStorageKey]);

  const markIntroSeenToday = () => {
    try {
      window.localStorage.setItem(introStorageKey, getLocalDayKey());
    } catch {
      // ignore
    }
  };

  // Apply live palette to documentElement so modals & scrollbar match immediately
  useEffect(() => {
    document.documentElement.setAttribute("data-palette", palette);
    try {
      window.localStorage.setItem(paletteStorageKey, palette);
    } catch {
      // ignore
    }
    return () => {
      document.documentElement.removeAttribute("data-palette");
    };
  }, [palette, paletteStorageKey]);

  // Once-per-day device gating is handled above; replay button still works anytime.

  // 100% pure native compositor scrolling for BOTH laptop trackpads & mouse wheels —
  // ZERO wheel event hijacking, native OS inertia, full monitor refresh rate (60 / 120 / 144Hz).

  // Zero-layout-read active chapter tracking via IntersectionObserver
  useEffect(() => {
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio);
          else visible.delete(entry.target.id);
        }
        let bestId = "";
        let bestRatio = -1;
        visible.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });
        if (bestId) setActiveChapter((prev) => (prev === bestId ? prev : bestId));
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0, 0.25, 0.6] }
    );
    for (const dot of CHAPTER_DOTS) {
      const el = document.getElementById(dot.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  // Cache scroll height via ResizeObserver so onScroll performs ZERO layout reads!
  useEffect(() => {
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const updateMax = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    const ro = new ResizeObserver(updateMax);
    ro.observe(document.body);
    window.addEventListener("resize", updateMax, { passive: true });

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, y / maxScroll))})`;
        }
        const shouldShowTop = y > 560;
        setShowBackTop((prev) => (prev === shouldShowTop ? prev : shouldShowTop));
        rafId = 0;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateMax);
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (visitLoggedRef.current) return;
    visitLoggedRef.current = true;
    void fetch(`/api/weddings/${wedding.slug}/analytics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "visit", label: `Visited ${wedding.slug}` }),
    }).catch(() => {});
  }, [wedding.slug]);

  const track = useCallback(
    (
      type: "visit" | "gallery_view" | "download" | "share" | "film_play" | "favorite",
      label: string
    ) => {
      void fetch(`/api/weddings/${wedding.slug}/analytics`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, label }),
      }).catch(() => {});
    },
    [wedding.slug]
  );

  const toggleFavorite = useCallback(
    (photoId: string) => {
      setFavorites((prev) => {
        const next = new Set(prev);
        if (next.has(photoId)) next.delete(photoId);
        else next.add(photoId);
        try {
          window.localStorage.setItem(favStorageKey, JSON.stringify(Array.from(next)));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [favStorageKey]
  );

  const handleSelectEvent = useCallback((evSlug: string) => {
    setActiveEventSlug(evSlug);
    const url = new URL(window.location.href);
    url.searchParams.set("event", evSlug);
    window.history.replaceState({}, "", url.toString());
  }, []);

  const handleJumpToEvent = useCallback(
    (evSlug: string) => {
      handleSelectEvent(evSlug);
      setTimeout(() => {
        document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    },
    [handleSelectEvent]
  );

  const handleOpenDeckPhoto = useCallback(
    (idx: number) => setLightboxState({ photos: wedding.photos.slice(0, 6), index: idx }),
    [wedding.photos]
  );

  const handleOpenLightbox = useCallback(
    (photos: PhotoItem[], index: number) => setLightboxState({ photos, index }),
    []
  );

  const handleUnlockEvent = useCallback(
    (evSlug: string) => setUnlockedEvents((prev) => new Set([...Array.from(prev), evSlug])),
    []
  );

  const handleOpenFindMe = useCallback(() => setFindMeOpen(true), []);
  const handleOpenShare = useCallback(() => setShareOpen(true), []);
  const handleGuestbookAdded = useCallback(
    (entry: GuestbookEntry) => setGuestbook((prev) => [entry, ...prev]),
    []
  );

  const videoCountByEvent = useMemo(() => {
    const map: Record<string, number> = {};
    wedding.videos.forEach((v) => {
      if (v.eventSlug) map[v.eventSlug] = (map[v.eventSlug] ?? 0) + 1;
    });
    return map;
  }, [wedding.videos]);

  const activeEvent = wedding.events.find((e) => e.slug === activeEventSlug);
  const favoritePhotos = useMemo(
    () => wedding.photos.filter((p) => favorites.has(p.id)),
    [wedding.photos, favorites]
  );

  const marqueeItems = [
    wedding.coupleDisplay.toUpperCase(),
    wedding.displayDate.toUpperCase(),
    wedding.venue.toUpperCase(),
    wedding.location.toUpperCase(),
    ...wedding.events.filter((e) => e.enabled).map((e) => e.name.toUpperCase()),
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div data-palette={palette} className="min-h-screen paper-surface text-charcoal">
      {/* Top Reading Progress Rail */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-[60] h-[2px] origin-left bg-champagne pointer-events-none"
        style={{ transform: "scaleX(0)" }}
      />

      {/* Right edge intentionally clean (side scrollbar & indicator dots hidden) */}

      {/* Bottom-Left Live Luxury Theme / Color Template Switcher */}
      {entered && (
        <div className="no-print fixed bottom-5 left-5 z-40">
          <AnimatePresence>
            {paletteOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.2 }}
                className="mb-2 border border-charcoal/20 bg-pure p-3 shadow-xl space-y-1.5 min-w-[190px]"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink-muted px-2 pb-1">
                  Color Editions
                </p>
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPalette(p.id);
                      setPaletteOpen(false);
                    }}
                    className={`w-full cursor-pointer flex items-center gap-2.5 px-2 py-2 text-left text-xs transition-colors ${
                      palette === p.id
                        ? "bg-beige text-charcoal font-medium"
                        : "text-ink-muted hover:bg-ivory hover:text-charcoal"
                    }`}
                  >
                    <span className="flex h-4 w-4 overflow-hidden rounded-full border border-black/15 shrink-0">
                      <span className="w-1/2 h-full" style={{ backgroundColor: p.bg }} />
                      <span className="w-1/2 h-full" style={{ backgroundColor: p.swatch }} />
                    </span>
                    <span>{p.name}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={() => setPaletteOpen((o) => !o)}
            aria-label="Switch color template"
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-hairline bg-pure px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-charcoal shadow-[0_12px_30px_-10px_rgba(0,0,0,0.2)] hover:border-champagne transition-all"
          >
            <Palette className="h-3.5 w-3.5 text-champagne" />
            <span className="hidden sm:inline">Theme</span>
          </button>
        </div>
      )}

      {/* Refined Floating Back-to-Top Control */}
      <AnimatePresence>
        {entered && showBackTop && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.25 }}
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
            className="no-print fixed bottom-5 right-5 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#B8935A]/60 bg-[#1E1916] text-[#FAF7F2] shadow-[0_14px_30px_-8px_rgba(15,13,12,0.45)] transition-colors hover:bg-[#B8935A] hover:text-[#1E1916]"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Simple, Quiet Luxury Intro Page (shows once per device per calendar day) */}
      {!entered && (
        <CinematicIntro
          brideName={wedding.brideName}
          groomName={wedding.groomName}
          displayDate={wedding.displayDate}
          location={wedding.location}
          venue={wedding.venue}
          heroImage={wedding.heroImage}
          onEnter={() => {
            markIntroSeenToday();
            setEntered(true);
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {/* Main Wedding Archive Website */}
      <div>
        <WeddingNavbar
          monogram={wedding.monogram}
          coupleDisplay={wedding.coupleDisplay}
          favoritesCount={favorites.size}
          activeSection={activeChapter}
          onShare={() => setShareOpen(true)}
          onOpenFavorites={() => setFavoritesDrawerOpen(true)}
          onOpenFindMe={() => setFindMeOpen(true)}
          onReplayIntro={() => setEntered(false)}
        />

        {/* Clean Full-Bleed Starting Section — Native Smooth Scroll, Zero Parallax Calculations */}
        <section
          id="hero"
          className="relative flex min-h-screen flex-col justify-end overflow-hidden bg-[#1E1916] text-[#FAF7F2]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={wedding.heroImage}
            alt={wedding.coupleDisplay}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Balanced warm scrim so faces and architecture stay luminous */}
          <div className="absolute inset-0 z-[1] bg-gradient-to-t from-[#0F0D0C]/82 via-[#1E1916]/18 to-[#0F0D0C]/38" />

          {/* Subtle static corner hairline framing */}
          <ArchitecturalOverlay accent="#DFC8A2" className="z-[2]" />

          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-12 pb-12 sm:pb-16 pt-32">
            <div className="flex flex-col items-center text-center">
              <motion.p
                initial={false}
                animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#DFC8A2]"
              >
                {wedding.displayDate} · {wedding.venue}, {wedding.location}
              </motion.p>

              <BlurText
                as="h1"
                text={`${wedding.groomName} & ${wedding.brideName}`}
                delay={0.2}
                step={0.12}
                className="mt-4 font-serif text-[clamp(2.9rem,8vw,6.8rem)] font-light leading-[1.08] tracking-[-0.02em] text-[#FAF7F2]"
              />

              <motion.p
                initial={false}
                animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
                transition={{ duration: 0.85, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 max-w-lg text-xs sm:text-sm leading-relaxed text-[#FAF7F2]/82"
              >
                {wedding.tagline}
              </motion.p>

              <motion.div
                initial={false}
                animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                transition={{ duration: 0.8, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("events")?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="btn-sheen inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#FAF7F2] px-8 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#1E1916] transition-all hover:bg-[#DFC8A2]"
                >
                  Explore Gallery <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFindMeOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#FAF7F2]/45 bg-[#0F0D0C]/35 px-7 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#FAF7F2] transition-all hover:border-[#DFC8A2] hover:text-[#DFC8A2]"
                >
                  <ScanFace className="h-3.5 w-3.5" /> Find Your Photos
                </button>
              </motion.div>
            </div>

            {/* Minimal Bottom Hairline Edition Bar */}
            <motion.div
              initial={false}
              animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: 0.75, delay: 0.78, ease: [0.22, 1, 0.36, 1] }}
              className="mt-12 sm:mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/18 pt-5 text-[10px] uppercase tracking-[0.24em] text-[#FAF7F2]/75"
            >
              <span>{wedding.events.filter((e) => e.enabled).length} Celebrations</span>
              <span>{wedding.photos.length} Photographs</span>
              <span>{wedding.videos.length} Wedding Films</span>
              <span className="hidden sm:inline text-[#DFC8A2]">{wedding.displayDate}</span>
            </motion.div>
          </div>
        </section>

        {/* Infinite Pure-GPU Marquee */}
        <div className="marquee-container overflow-hidden border-y border-[#D6BC91]/22 gradient-burgundy-noir py-3.5 text-[#FAF7F0] select-none">
          <div className="marquee-track">
            {[...marqueeItems, ...marqueeItems].map((txt, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-6 pr-6 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-white/90 whitespace-nowrap"
              >
                <span>{txt}</span>
                <span className="h-1 w-1 rounded-full bg-champagne-light" />
              </span>
            ))}
          </div>
        </div>

        {/* Interactive 5-Card Fanned Print Deck (memoized — zero re-renders on scroll chapter updates!) */}
        <MemoMemoryDeck
          photos={wedding.photos}
          onOpenPhoto={handleOpenDeckPhoto}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          allowDownloads={wedding.settings.allowDownloads}
        />

        {/* Epigraph with animated warm linen ambient light */}
        <section className="relative overflow-hidden border-b border-rose-clay/70 bg-linen py-20 sm:py-26">
          <AmbientEditorialBackground variant="warm" withMotes />
          <div className="relative z-10 mx-auto max-w-4xl px-5 text-center">
            <EditorialReveal y={14}>
              <span className="wax-seal h-11 w-11 font-mono text-[10px] tracking-[0.06em] mb-6">
                {wedding.monogram.replace(/\s+/g, "")}
              </span>
            </EditorialReveal>
            <EditorialReveal delay={0.1} y={18}>
              <p className="font-serif italic text-2xl sm:text-4xl font-normal leading-snug text-charcoal">
                &ldquo;{wedding.tagline}&rdquo;
              </p>
            </EditorialReveal>
            <GoldRuleDraw className="mx-auto my-6 w-24" delay={0.2} />
            <EditorialReveal delay={0.22} y={10}>
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-champagne">
                {wedding.hostsLine}
              </p>
            </EditorialReveal>
          </div>
        </section>

        {/* Event Explorer + Search + Find Me + 4 Archive Layouts */}
        <MemoEventGallery
          slug={wedding.slug}
          coupleDisplay={wedding.coupleDisplay}
          events={wedding.events}
          photos={wedding.photos}
          videoCountByEvent={videoCountByEvent}
          activeEventSlug={activeEventSlug}
          onSelectEvent={handleSelectEvent}
          unlockedEvents={unlockedEvents}
          onUnlockEvent={handleUnlockEvent}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onOpenLightbox={handleOpenLightbox}
          onOpenFindMe={handleOpenFindMe}
          allowDownloads={wedding.settings.allowDownloads}
          allowCollectionDownload={wedding.settings.allowCollectionDownload}
          onTrack={track}
        />

        {/* 4K Wedding Film Theater */}
        <MemoVideoSection
          videos={wedding.videos}
          coupleDisplay={wedding.coupleDisplay}
          onTrack={track}
        />

        {/* Signature Full-Bleed Moment & Exhibition Photo Wall */}
        <MemoExhibitionWall
          photos={wedding.photos}
          coupleDisplay={wedding.coupleDisplay}
          onOpenLightbox={handleOpenLightbox}
        />

        {/* Couple Story, Weekend Recap & Vendor Credits */}
        <MemoStoryTimeline
          story={wedding.story}
          timeline={wedding.timeline}
          concierge={wedding.concierge}
          onJumpToEvent={handleJumpToEvent}
        />

        {/* Time Married Counter, Keepsake Card, Print Order, Soundtrack, Guestbook & Uploads */}
        <MemoGuestMemories
          wedding={wedding}
          guestbook={guestbook}
          guestUploads={wedding.guestUploads}
          onGuestbookAdded={handleGuestbookAdded}
          onOpenShare={handleOpenShare}
        />

        {/* Luxury Multi-Column Wedding Footer */}
        <footer className="gradient-burgundy-noir text-[#FAF7F0] border-t border-[#D6BC91]/22">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-20 sm:py-24">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 pb-14 border-b border-[#D6BC91]/18">
              {/* Column 1: Couple Identity */}
              <div className="lg:col-span-5">
                <div className="flex items-center gap-4">
                  <span className="wax-seal h-12 w-12 font-serif text-base tracking-[0.06em] shrink-0">
                    {wedding.monogram.replace(/\s+/g, "")}
                  </span>
                  <div>
                    <p className="editorial-kicker text-[#D6BC91]">Thank You for Coming</p>
                    <h2 className="font-serif text-4xl sm:text-5xl font-light text-[#FAF7F0] leading-none mt-1">
                      {wedding.groomName}{" "}
                      <span className="italic text-[#D6BC91]">&amp;</span>{" "}
                      {wedding.brideName}
                    </h2>
                  </div>
                </div>
                <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#D6BC91]/90">
                  {wedding.displayDate} · {wedding.venue}, {wedding.location}
                </p>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FAF7F0]/75">
                  This wedding website will stay online forever so family and friends can come back anytime to see photos, watch videos, and remember our happiest days together.
                </p>
              </div>

              {/* Column 2: Explore */}
              <div className="lg:col-span-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D6BC91] mb-4">
                  Explore
                </p>
                <ul className="space-y-2.5 text-sm text-[#FAF7F0]/78">
                  {[
                    { id: "hero", label: "Home" },
                    { id: "deck", label: "Favourite Photos" },
                    { id: "events", label: "All Functions" },
                    { id: "films", label: "Wedding Videos" },
                    { id: "story", label: "Our Story" },
                    { id: "share-memories", label: "Wishes & Guestbook" },
                  ].map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() =>
                          item.id === "hero"
                            ? window.scrollTo({ top: 0, behavior: "smooth" })
                            : document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" })
                        }
                        className="cursor-pointer hover:text-[#D6BC91] transition-colors"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Column 3: Functions */}
              <div className="lg:col-span-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D6BC91] mb-4">
                  Functions
                </p>
                <ul className="space-y-2.5 text-sm text-[#FAF7F0]/78">
                  {wedding.events
                    .filter((e) => e.enabled)
                    .map((ev) => (
                      <li key={ev.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpToEvent(ev.slug)}
                          className="cursor-pointer hover:text-[#D6BC91] transition-colors text-left"
                        >
                          {ev.name}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Column 4: Quick Actions */}
              <div className="lg:col-span-3 flex flex-col justify-between gap-6">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D6BC91] mb-4">
                    Quick Actions
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => setFindMeOpen(true)}
                      className="cursor-pointer rounded-full bg-[#FAF7F0] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[#211D1A] hover:bg-[#D6BC91] transition-colors text-center"
                    >
                      Find Your Photos
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="cursor-pointer rounded-full border border-[#D6BC91]/45 px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#FAF7F0] hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors text-center"
                    >
                      Share Link &amp; QR Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntered(false)}
                      className="cursor-pointer rounded-full border border-white/20 px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#FAF7F0]/80 hover:border-[#D6BC91]/60 hover:text-[#D6BC91] transition-colors text-center"
                    >
                      Replay Welcome Screen
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Credits Bar */}
            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#FAF7F0]/62">
              <div>
                {wedding.settings.showStudioBranding && studio ? (
                  <p>
                    Photos &amp; videos by{" "}
                    <span className="font-serif italic text-base text-[#D6BC91]">
                      {studio.name}
                    </span>{" "}
                    · {studio.city}
                  </p>
                ) : (
                  <p>{wedding.coupleDisplay} · Wedding Memories</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 text-[10px] uppercase tracking-[0.22em]">
                <Link href="/" className="hover:text-[#D6BC91] transition-colors">
                  FOREVER Home
                </Link>
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1 hover:text-[#D6BC91] transition-colors"
                >
                  Studio Login <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Find Your Photos (On-Device Fast Neural Matcher + Shared Index) */}
      <FindMyPhotosModal
        open={findMeOpen}
        onClose={() => setFindMeOpen(false)}
        photos={wedding.photos}
        coupleDisplay={wedding.coupleDisplay}
        weddingSlug={wedding.slug}
        onOpenLightbox={(photos, index) => setLightboxState({ photos, index })}
        allowDownloads={wedding.settings.allowDownloads}
      />

      {/* Fullscreen Lightbox */}
      <Lightbox
        photos={lightboxState.photos}
        activeIndex={lightboxState.index}
        onClose={() => setLightboxState((s) => ({ ...s, index: null }))}
        onChangeIndex={(index) => setLightboxState((s) => ({ ...s, index }))}
        isFavorite={(id) => favorites.has(id)}
        onToggleFavorite={toggleFavorite}
        allowDownloads={wedding.settings.allowDownloads}
        coupleDisplay={wedding.coupleDisplay}
        onTrack={track}
      />

      {/* Share & QR Modal */}
      <ShareQrModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        slug={wedding.slug}
        coupleDisplay={wedding.coupleDisplay}
        displayDate={wedding.displayDate}
        activeEventSlug={activeEvent?.slug}
        activeEventName={activeEvent?.name}
        allowCollectionDownload={wedding.settings.allowCollectionDownload}
        onTrack={track}
      />

      {/* Favorites Drawer */}
      <AnimatePresence>
        {favoritesDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] flex justify-end bg-black/60"
            onClick={() => setFavoritesDrawerOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Saved favorite photographs"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-ivory p-6 sm:p-8 shadow-2xl border-l border-rose-clay/70"
            >
              <div className="flex items-center justify-between border-b border-charcoal/14 pb-4">
                <div>
                  <p className="editorial-kicker text-champagne">Saved Selection</p>
                  <h3 className="font-serif text-3xl font-normal text-charcoal">
                    Favorites ({favoritePhotos.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFavoritesDrawerOpen(false)}
                  aria-label="Close favorites"
                  className="cursor-pointer border border-charcoal/20 p-2 hover:border-champagne"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 flex-1 overflow-y-auto space-y-3">
                {favoritePhotos.length === 0 ? (
                  <div className="py-16 text-center text-ink-muted">
                    <Heart className="mx-auto h-7 w-7 opacity-40" />
                    <p className="mt-3 font-serif text-2xl text-charcoal">No plates saved yet</p>
                    <p className="mt-1 text-sm">Tap the heart on any photo to keep a shortlist.</p>
                  </div>
                ) : (
                  favoritePhotos.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-4 border border-charcoal/12 bg-pure p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFavoritesDrawerOpen(false);
                          setLightboxState({ photos: favoritePhotos, index: idx });
                        }}
                        className="h-16 w-20 shrink-0 overflow-hidden cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={p.title} className="h-full w-full object-cover" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg text-charcoal">{p.title}</p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-champagne">
                          {p.eventSlug.replace(/-/g, " ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(p.id)}
                        aria-label="Remove favorite"
                        className="cursor-pointer p-2 text-ink-muted hover:text-champagne"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Heart,
  Maximize2,
  Pause,
  Play,
} from "lucide-react";
import type { PhotoItem } from "@/lib/types";
import { triggerDownload } from "@/lib/utils";

/**
 * Favourite Photos — Interactive 5-card fanned archival print stack.
 * Features:
 * - Hover fan-out across the deck & tactile per-card lift (pure 2D GPU transform/opacity)
 * - Subtle champagne border & inner photo zoom + View Fullscreen cue on front print
 * - Quick Favorite toggle (persisted) & Download button on active plate
 * - Keyboard navigation (← / →) & mobile touch swipe
 * - Optional gentle Auto-Play slideshow (pauses on hover & off-screen)
 * - Interactive dot indicator bar for direct plate jumping
 */
export default function MemoryDeckShowcase({
  photos,
  onOpenPhoto,
  favorites,
  onToggleFavorite,
  allowDownloads = true,
}: {
  photos: PhotoItem[];
  onOpenPhoto: (index: number) => void;
  favorites?: Set<string>;
  onToggleFavorite?: (photoId: string) => void;
  allowDownloads?: boolean;
}) {
  const deck = photos.slice(0, 6);
  const [active, setActive] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [deckHovered, setDeckHovered] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [inView, setInView] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const touchStartX = useRef<number | null>(null);

  // Pause auto-play automatically when section leaves the viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Optional gentle slideshow (only runs when user explicitly turns it on, paused on hover & off-screen)
  useEffect(() => {
    if (!autoPlay || deckHovered || !inView || deck.length < 2) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % deck.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [autoPlay, deckHovered, inView, deck.length]);

  if (deck.length < 3) return null;

  const next = () => setActive((i) => (i + 1) % deck.length);
  const prev = () => setActive((i) => (i - 1 + deck.length) % deck.length);
  const current = deck[active];
  const isCurrentFav = Boolean(favorites?.has(current.id));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 42) {
      if (delta < 0) next();
      else prev();
    }
  };

  return (
    <section
      ref={sectionRef}
      id="deck"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Favourite Photos stack"
      className="relative overflow-hidden border-b border-hairline bg-beige/45 py-16 sm:py-22 scroll-mt-20 outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-champagne/40"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Editorial Copy & Controls */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between gap-4">
              <p className="editorial-kicker text-champagne">
                Top Picks · {(active + 1).toString().padStart(2, "0")} /{" "}
                {deck.length.toString().padStart(2, "0")}
              </p>
              <button
                type="button"
                onClick={() => setAutoPlay((p) => !p)}
                aria-pressed={autoPlay}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-clay/80 bg-pure px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted hover:border-champagne hover:text-charcoal transition-colors"
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-3 w-3 text-champagne-dark" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 text-champagne-dark" /> Slideshow
                  </>
                )}
              </button>
            </div>

            <h2 className="mt-4 editorial-title text-5xl sm:text-6xl text-charcoal">
              Favourite Photos
            </h2>
            <div className="gold-rule my-5 w-20" />

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="font-serif text-2xl sm:text-3xl font-normal text-charcoal leading-snug">
                  {current.title}
                </p>
                <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-md">
                  {current.caption || "Hover any print to peek, click to bring it forward, or use arrow keys."}
                </p>
                <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-brass">
                  {current.eventSlug.replace(/-/g, " ")} · Photo by {current.photographer || "Lumière Atelier"}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Primary Controls */}
            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous photo"
                className="cursor-pointer flex h-11 w-11 items-center justify-center rounded-full border border-rose-clay bg-pure text-charcoal transition-colors hover:border-champagne hover:text-champagne-dark"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next photo"
                className="lux-btn-primary btn-sheen h-11 px-7"
              >
                Next Photo <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPhoto(active)}
                aria-label="Open photo fullscreen"
                title="View fullscreen"
                className="cursor-pointer flex h-11 w-11 items-center justify-center rounded-full border border-rose-clay bg-pure text-charcoal transition-colors hover:border-champagne hover:text-champagne-dark"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(current.id)}
                  aria-label={isCurrentFav ? "Remove from favorites" : "Save to favorites"}
                  title={isCurrentFav ? "Saved" : "Save photo"}
                  className={`cursor-pointer flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                    isCurrentFav
                      ? "border-champagne bg-champagne/15 text-champagne-dark"
                      : "border-rose-clay bg-pure text-charcoal hover:border-champagne"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isCurrentFav ? "fill-[#B8935A] text-[#B8935A]" : ""}`} />
                </button>
              )}
              {allowDownloads && (
                <button
                  type="button"
                  onClick={() =>
                    void triggerDownload(
                      current.url,
                      `${current.eventSlug}-${current.order}.jpg`
                    )
                  }
                  aria-label="Download active photograph"
                  title="Download photograph"
                  className="cursor-pointer flex h-11 w-11 items-center justify-center rounded-full border border-rose-clay bg-pure text-charcoal transition-colors hover:border-champagne hover:text-champagne-dark"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Direct Plate Jump Dots */}
            <div className="mt-7 flex items-center gap-2" role="tablist" aria-label="Select print">
              {deck.map((p, idx) => {
                const isActive = idx === active;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show ${p.title}`}
                    onClick={() => setActive(idx)}
                    className={`cursor-pointer h-1.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-8 bg-champagne"
                        : "w-2 bg-rose-clay hover:bg-champagne/60"
                    }`}
                  />
                );
              })}
              <span className="ml-2 font-mono text-[10px] text-ink-muted hidden sm:inline">
                Swipe or ← →
              </span>
            </div>
          </div>

          {/* 5-Card Fanned Print Stack — Center Card Always Stays On Top */}
          <div
            className="lg:col-span-7 relative h-[360px] sm:h-[470px] flex items-center justify-center select-none"
            onMouseEnter={() => setDeckHovered(true)}
            onMouseLeave={() => {
              setDeckHovered(false);
              setHoveredIdx(null);
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {deck.map((photo, idx) => {
              const offset = (idx - active + deck.length) % deck.length;
              const normalized =
                offset > deck.length / 2 ? offset - deck.length : offset;
              const abs = Math.abs(normalized);
              if (abs > 2) return null;

              const isFront = normalized === 0;
              const isHovered = hoveredIdx === idx;
              const dir = normalized < 0 ? -1 : 1;

              // Restrained fan-out on deck hover so cards never crowd the left column
              const spreadX = deckHovered ? 62 : 48;
              const spreadRot = deckHovered ? 5 : 3.8;

              // Side cards stay strictly behind the center card; hovering one gives a subtle outward peek
              const sidePeekX = !isFront && isHovered ? dir * 16 : 0;
              const translateX = normalized * spreadX + sidePeekX;
              const baseY = abs * 12;
              const hoverLiftY = isHovered ? (isFront ? -10 : -8) : 0;
              const translateY = baseY + hoverLiftY;
              const rotateZ =
                !isFront && isHovered
                  ? normalized * (spreadRot + 0.8)
                  : normalized * spreadRot;
              const scale = isFront
                ? isHovered
                  ? 1.028
                  : 1
                : isHovered
                ? 1 - abs * 0.062 + 0.015
                : 1 - abs * 0.062;

              // Strict natural stacking order: middle card is ALWAYS on top
              const zIndex = 30 - abs * 6;
              const isFav = Boolean(favorites?.has(photo.id));

              return (
                <button
                  key={photo.id}
                  type="button"
                  aria-label={isFront ? `View ${photo.title} fullscreen` : `Bring ${photo.title} to front`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                  onClick={() => {
                    if (isFront) onOpenPhoto(idx);
                    else {
                      setActive(idx);
                      setHoveredIdx(null);
                    }
                  }}
                  style={{
                    zIndex,
                    transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateZ}deg) scale(${scale})`,
                    transition:
                      "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease",
                  }}
                  className={`group absolute w-[78%] sm:w-[66%] max-w-[510px] cursor-pointer rounded-[6px] bg-pure p-3 sm:p-4 border text-left shadow-[0_14px_30px_-14px_rgba(30,25,22,0.22)] outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] ${
                    isFront
                      ? isHovered
                        ? "border-champagne"
                        : "border-champagne/80"
                      : isHovered
                      ? "border-champagne/75"
                      : "border-rose-clay/80"
                  }`}
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[3px] bg-linen">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.title}
                      width={photo.width || 1600}
                      height={photo.height || 1000}
                      loading="eager"
                      decoding="async"
                      className={`h-full w-full object-cover object-center transition-transform duration-500 ease-out ${
                        isFront && isHovered ? "scale-[1.035]" : "scale-100"
                      }`}
                    />

                    {/* Subtle tonal depth veil for rear cards (opaque paper stock, zero bleed-through) */}
                    {!isFront && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                          abs === 1 ? "bg-[#FAF7F2]/16" : "bg-[#FAF7F2]/30"
                        } ${isHovered ? "opacity-0" : "opacity-100"}`}
                      />
                    )}

                    {/* Clean fullscreen pill on the center image only */}
                    {isFront && (
                      <span
                        className={`pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E1916]/82 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[#FAF7F2] transition-opacity duration-200 ${
                          isHovered ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <Maximize2 className="h-2.5 w-2.5 text-[#DFC8A2]" />
                        View Fullscreen
                      </span>
                    )}

                    {isFav && (
                      <span className="pointer-events-none absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF7F2]/92 text-[#B8935A]">
                        <Heart className="h-3.5 w-3.5 fill-[#B8935A]" />
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-3 px-0.5">
                    <span
                      className={`font-serif text-base sm:text-lg truncate transition-colors ${
                        isHovered && isFront
                          ? "text-champagne-dark"
                          : "text-charcoal"
                      }`}
                    >
                      {photo.title}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-champagne shrink-0">
                      {(idx + 1).toString().padStart(2, "0")} · {photo.eventSlug.replace(/-/g, " ")}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

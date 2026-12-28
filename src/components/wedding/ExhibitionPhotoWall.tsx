"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2 } from "lucide-react";
import type { PhotoItem } from "@/lib/types";
import { EditorialReveal, GoldRuleDraw, MaskedHeading } from "@/components/wedding/RevealFrame";
import AmbientEditorialBackground from "@/components/ui/AmbientEditorialBackground";
import { ParallaxImage } from "@/components/ui/EditorialMotion";
import {
  AnimatedCard,
  AnimatedCardPart,
} from "@/components/ui/MotionCards";

type WallFilter = "all" | "portraits" | "ceremonies" | "celebrations";

const WALL_FILTERS: Array<{ id: WallFilter; label: string }> = [
  { id: "all", label: "All Photos" },
  { id: "portraits", label: "Couple" },
  { id: "ceremonies", label: "Rituals" },
  { id: "celebrations", label: "Celebrations" },
];

function classifyPhoto(p: PhotoItem): Exclude<WallFilter, "all"> {
  const s = p.eventSlug.toLowerCase();
  if (s === "pre-wedding" || p.aspect === "portrait") return "portraits";
  if (s === "haldi" || s === "mehendi" || s === "wedding-ceremony") return "ceremonies";
  return "celebrations";
}

function ExhibitionPlate({
  photo,
  number,
  aspectClass,
  index = 0,
  onClick,
}: {
  photo: PhotoItem;
  number: string;
  aspectClass: string;
  index?: number;
  onClick: () => void;
}) {
  return (
    <AnimatedCard
      index={index}
      interactive
      onClick={onClick}
      className="group h-full flex flex-col cursor-zoom-in rounded-[2px] bg-pure p-3 sm:p-4 border border-rose-clay/75 transition-colors duration-300 hover:border-[#B8935A]/75"
    >
      {/* Always render images at opacity-100 — never gate visibility on React onLoad (avoids cached/SSR blank boxes!) */}
      <div className={`relative w-full overflow-hidden bg-linen ${aspectClass}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt={photo.title}
          width={photo.width || 1600}
          height={photo.height || 1067}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.025]"
        />
        <div className="pointer-events-none absolute inset-0 bg-[#1E1916]/0 transition-colors duration-300 group-hover:bg-[#1E1916]/12" />
        <span className="pointer-events-none absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF7F2]/92 text-[#1E1916] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </div>

      <AnimatedCardPart className="mt-3.5 flex items-baseline justify-between gap-4 px-0.5">
        <div className="min-w-0">
          <p className="font-serif text-lg sm:text-xl font-normal text-charcoal truncate group-hover:text-champagne-dark transition-colors">
            {photo.title}
          </p>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-ink-muted truncate">
            {photo.eventSlug.replace(/-/g, " ")}
            {photo.photographer ? ` · ${photo.photographer}` : ""}
          </p>
        </div>
        <span className="font-mono text-[10px] tracking-[0.16em] text-champagne-dark shrink-0">
          {number}
        </span>
      </AnimatedCardPart>
    </AnimatedCard>
  );
}

export default function ExhibitionPhotoWall({
  photos,
  coupleDisplay,
  onOpenLightbox,
}: {
  photos: PhotoItem[];
  coupleDisplay: string;
  onOpenLightbox: (photos: PhotoItem[], index: number) => void;
}) {
  const [filter, setFilter] = useState<WallFilter>("all");

  const uniquePhotos = useMemo(() => {
    const seen = new Set<string>();
    return photos.filter((p) => {
      if (seen.has(p.url)) return false;
      seen.add(p.url);
      return true;
    });
  }, [photos]);

  const curatedPhotos = useMemo(() => {
    if (filter === "all") return uniquePhotos.slice(0, 7);
    return uniquePhotos.filter((p) => classifyPhoto(p) === filter);
  }, [uniquePhotos, filter]);

  if (uniquePhotos.length < 4) return null;

  const signature =
    uniquePhotos.find((p) => p.eventSlug === "wedding-ceremony") ?? uniquePhotos[0];

  return (
    <div className="paper-surface">
      {/* A. SIGNATURE FULL-BLEED MOMENT WITH CONTINUOUS SCROLL PARALLAX */}
      <section className="relative flex min-h-[62vh] sm:min-h-[72vh] items-center justify-center overflow-hidden bg-[#1E1916] text-[#FAF7F2]">
        <div className="absolute inset-0">
          <ParallaxImage
            src={signature.url}
            alt={signature.title}
            offset={44}
            className="h-full w-full"
            imgClassName="opacity-85"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F0D0C]/85 via-[#1E1916]/24 to-[#0F0D0C]/55" />

        <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
          <EditorialReveal>
            <p className="editorial-kicker text-[#D6BC91]">Special Moment</p>
            <h2 className="mt-5 font-serif italic text-4xl sm:text-6xl lg:text-[4.4rem] font-light leading-[1.08] text-[#FAF7F0]">
              &ldquo;Surrounded by family blessings, every smile felt timeless.&rdquo;
            </h2>
            <GoldRuleDraw className="mx-auto my-8 w-32" delay={0.18} />
            <p className="editorial-kicker text-[#FAF7F0]/80">
              {signature.title} · {coupleDisplay}
            </p>
            <button
              type="button"
              onClick={() => onOpenLightbox([signature], 0)}
              className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D6BC91]/70 bg-[#211D1A]/45 px-7 py-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[#FAF7F0] hover:bg-[#FAF7F0] hover:text-[#211D1A] transition-colors"
            >
              <Maximize2 className="h-3 w-3" /> View Full Photo
            </button>
          </EditorialReveal>
        </div>
      </section>

      {/* B. BALANCED MUSEUM EXHIBITION WALL */}
      <section className="relative overflow-hidden py-16 sm:py-24 border-b border-rose-clay/70 bg-ivory">
        <AmbientEditorialBackground variant="light" withMotes={false} />
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          {/* Header & Interactive Filter Strip */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 border-b border-hairline">
            <div>
              <p className="editorial-kicker text-champagne-dark">
                Photo Gallery · Handpicked Moments
              </p>
              <MaskedHeading delay={0.06} className="mt-3">
                <h2 className="editorial-title text-5xl sm:text-6xl lg:text-[4.6rem] text-charcoal">
                  Best Moments
                </h2>
              </MaskedHeading>
            </div>

            <div
              role="tablist"
              aria-label="Filter exhibition wall"
              className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar pb-1"
            >
              {WALL_FILTERS.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`relative shrink-0 cursor-pointer pb-2 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors ${
                      active ? "text-charcoal" : "text-ink-muted hover:text-charcoal"
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="exhibitionFilterUnderline"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#B89A67]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Balanced Architectural Museum Hang */}
          <AnimatePresence mode="wait">
            <motion.div
              key={filter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-12"
            >
              {filter === "all" && curatedPhotos.length >= 7 ? (
                <div className="space-y-6 sm:space-y-8">
                  {/* Row 1: Feature Landscape (8) + Companion Portrait (4) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
                    <div className="lg:col-span-8">
                      <ExhibitionPlate
                        photo={curatedPhotos[0]}
                        index={0}
                        number="PL · 01"
                        aspectClass="aspect-[16/10] lg:h-[460px] lg:aspect-auto"
                        onClick={() => onOpenLightbox(curatedPhotos, 0)}
                      />
                    </div>
                    <div className="lg:col-span-4">
                      <ExhibitionPlate
                        photo={curatedPhotos[1]}
                        index={1}
                        number="PL · 02"
                        aspectClass="aspect-[4/5] lg:h-[460px] lg:aspect-auto"
                        onClick={() => onOpenLightbox(curatedPhotos, 1)}
                      />
                    </div>
                  </div>

                  {/* Row 2: Balanced Triptych (4 + 4 + 4) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
                    {curatedPhotos.slice(2, 5).map((p, i) => (
                      <ExhibitionPlate
                        key={p.id}
                        photo={p}
                        index={i + 2}
                        number={`PL · 0${i + 3}`}
                        aspectClass="aspect-[4/3]"
                        onClick={() => onOpenLightbox(curatedPhotos, i + 2)}
                      />
                    ))}
                  </div>

                  {/* Row 3: Diptych (5 + 7) — equal row height */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
                    <div className="lg:col-span-5">
                      <ExhibitionPlate
                        photo={curatedPhotos[5]}
                        index={5}
                        number="PL · 06"
                        aspectClass="aspect-[4/3] lg:h-[400px] lg:aspect-auto"
                        onClick={() => onOpenLightbox(curatedPhotos, 5)}
                      />
                    </div>
                    <div className="lg:col-span-7">
                      <ExhibitionPlate
                        photo={curatedPhotos[6]}
                        index={6}
                        number="PL · 07"
                        aspectClass="aspect-[16/10] lg:h-[400px] lg:aspect-auto"
                        onClick={() => onOpenLightbox(curatedPhotos, 6)}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
                  {curatedPhotos.map((p, i) => (
                    <ExhibitionPlate
                      key={p.id}
                      photo={p}
                      number={`PL · ${(i + 1).toString().padStart(2, "0")}`}
                      aspectClass="aspect-[4/3]"
                      onClick={() => onOpenLightbox(curatedPhotos, i)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

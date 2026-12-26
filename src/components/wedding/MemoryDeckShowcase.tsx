"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import type { PhotoItem } from "@/lib/types";
import { EditorialReveal, GoldRuleDraw, MaskedHeading } from "@/components/wedding/RevealFrame";

export default function MemoryDeckShowcase({
  photos,
  onOpenPhoto,
}: {
  photos: PhotoItem[];
  onOpenPhoto: (index: number) => void;
}) {
  const deck = photos.slice(0, 6);
  const [active, setActive] = useState(0);

  if (deck.length < 3) return null;

  const next = () => setActive((i) => (i + 1) % deck.length);
  const prev = () => setActive((i) => (i - 1 + deck.length) % deck.length);
  const current = deck[active];

  return (
    <section
      id="deck"
      className="relative overflow-hidden border-b border-hairline bg-beige/45 py-16 sm:py-22"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Editorial Copy & Controls */}
          <div className="lg:col-span-5">
            <EditorialReveal y={12}>
              <p className="editorial-kicker text-champagne">
                Top Picks · {(active + 1).toString().padStart(2, "0")} /{" "}
                {deck.length.toString().padStart(2, "0")}
              </p>
            </EditorialReveal>
            <MaskedHeading delay={0.06} className="mt-4">
              <h2 className="editorial-title text-5xl sm:text-6xl text-charcoal">
                Favourite <span className="italic text-champagne">Photos</span>
              </h2>
            </MaskedHeading>
            <GoldRuleDraw className="my-5 w-20 origin-left" delay={0.14} />

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="font-serif text-2xl sm:text-3xl font-normal text-charcoal leading-snug">
                  {current.title}
                </p>
                <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-md">
                  {current.caption || "Tap Next Photo to flip through our favourite wedding moments."}
                </p>
                <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-brass">
                  {current.eventSlug.replace(/-/g, " ")} · Photo by {current.photographer || "Lumière Atelier"}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Refined Pill Controls */}
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous photo"
                className="cursor-pointer flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-pure text-charcoal shadow-sm transition-colors hover:border-champagne hover:text-champagne"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next photo"
                className="lux-btn-primary btn-sheen h-12 px-7"
              >
                Next Photo <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenPhoto(active)}
                aria-label="Open photo fullscreen"
                className="cursor-pointer flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-pure text-charcoal shadow-sm transition-colors hover:border-champagne hover:text-champagne"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 3D Fanned Print Stack */}
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 relative h-[360px] sm:h-[470px] flex items-center justify-center [perspective:1200px]"
          >
            {deck.map((photo, idx) => {
              const offset = (idx - active + deck.length) % deck.length;
              const normalized =
                offset > deck.length / 2 ? offset - deck.length : offset;
              const isFront = normalized === 0;
              if (Math.abs(normalized) > 2) return null;

              const rotateZ = normalized * 4.2;
              const rotateY = normalized * -5;
              const translateX = normalized * 50;
              const translateY = Math.abs(normalized) * 14;
              const scale = 1 - Math.abs(normalized) * 0.075;
              const zIndex = 30 - Math.abs(normalized) * 5;
              const opacity = 1 - Math.abs(normalized) * 0.2;

              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  onClick={() => {
                    if (isFront) onOpenPhoto(idx);
                    else setActive(idx);
                  }}
                  animate={{ x: translateX, y: translateY, rotateZ, rotateY, scale, opacity }}
                  whileHover={isFront ? { scale: 1.025, rotateZ: -0.4, y: -6 } : { opacity: 0.96 }}
                  transition={{ type: "spring", stiffness: 210, damping: 24, mass: 0.85 }}
                  style={{ zIndex }}
                  className="absolute w-[84%] sm:w-[74%] max-w-[540px] cursor-pointer rounded-[6px] bg-pure p-3.5 sm:p-4 border border-hairline shadow-lg text-left"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[3px] bg-beige">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.title}
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-3 px-1">
                    <span className="font-serif text-base sm:text-lg text-charcoal truncate">
                      {photo.title}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-champagne shrink-0">
                      {(idx + 1).toString().padStart(2, "0")} · {photo.eventSlug.replace(/-/g, " ")}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

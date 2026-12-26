"use client";

import { ArrowUpRight, Award, Calendar, MapPin, Sparkles } from "lucide-react";
import type {
  ConciergeItem,
  WeddingStoryChapter,
  WeddingTimelineItem,
} from "@/lib/types";
import { EditorialReveal, GoldRuleDraw, MaskedHeading } from "@/components/wedding/RevealFrame";

const DRESS_SWATCHES = [
  { label: "Haldi · Yellow", hex: "#E4B23A" },
  { label: "Mehendi · Green", hex: "#6F8A72" },
  { label: "Sangeet · Navy", hex: "#1F2636" },
  { label: "Wedding · Red", hex: "#8E2F26" },
  { label: "Reception · Gold", hex: "#B89A67" },
];

export default function StoryAndTimeline({
  story,
  timeline,
  concierge = [],
  onJumpToEvent,
}: {
  story: WeddingStoryChapter[];
  timeline: WeddingTimelineItem[];
  concierge?: ConciergeItem[];
  onJumpToEvent: (eventSlug: string) => void;
}) {
  return (
    <div className="paper-surface">
      {/* COUPLE STORY — Fast opacity + translate3d reveals (zero clip-path scroll stutter!) */}
      <section id="story" className="py-16 sm:py-22 scroll-mt-16">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-charcoal/14">
            <div>
              <EditorialReveal y={12}>
                <p className="editorial-kicker text-champagne">
                  From First Meeting to the Wedding Day
                </p>
              </EditorialReveal>
              <MaskedHeading delay={0.06} className="mt-3">
                <h2 className="editorial-title text-5xl sm:text-6xl lg:text-7xl text-charcoal">
                  Our Story
                </h2>
              </MaskedHeading>
            </div>
          </div>

          <div className="mt-14 sm:mt-18 space-y-18 sm:space-y-24">
            {story.map((chapter, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <article
                  key={chapter.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
                >
                  <div
                    className={`lg:col-span-7 overflow-hidden rounded-[6px] bg-pure p-3 sm:p-4 border border-hairline shadow-sm ${
                      reversed ? "lg:order-2" : ""
                    }`}
                  >
                    <div className="relative aspect-[3/2] overflow-hidden bg-beige">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={chapter.imageUrl}
                        alt={chapter.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-[1.03]"
                      />
                    </div>
                  </div>

                  <div className={`lg:col-span-5 ${reversed ? "lg:order-1" : ""}`}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-champagne">
                      {chapter.eyebrow}
                    </p>
                    <h3 className="mt-3 font-serif text-4xl sm:text-5xl font-normal text-charcoal leading-tight">
                      {chapter.title}
                    </h3>
                    <div className="mt-4 flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-champagne" />
                        {chapter.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-champagne" />
                        {chapter.location}
                      </span>
                    </div>
                    <GoldRuleDraw className="my-6 w-16 origin-left" delay={0.12} />
                    <p className="text-sm sm:text-base leading-relaxed text-ink-muted">
                      {chapter.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* CELEBRATION RECAP TIMELINE (Past-tense accurate!) */}
      <section
        id="timeline"
        className="border-t border-charcoal/14 bg-beige py-16 sm:py-22 scroll-mt-16"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-charcoal/14">
            <div>
              <p className="editorial-kicker text-champagne">
                17–18 February 2026
              </p>
              <MaskedHeading delay={0.06} className="mt-3">
                <h2 className="editorial-title text-5xl sm:text-6xl text-charcoal">
                  Wedding Functions
                </h2>
              </MaskedHeading>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink-muted">
                Dress Colours:
              </span>
              {DRESS_SWATCHES.map((s) => (
                <span
                  key={s.label}
                  title={s.label}
                  className="h-4 w-4 rounded-full border border-charcoal/20"
                  style={{ backgroundColor: s.hex }}
                />
              ))}
            </div>
          </div>

          <div className="mt-6 divide-y divide-charcoal/14">
            {timeline.map((item, idx) => (
              <div
                key={item.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 py-7 items-start transition-colors hover:bg-ivory/60 px-3 -mx-3"
              >
                <div className="md:col-span-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-champagne">
                    0{idx + 1} · {item.dateLabel}
                  </p>
                  <p className="mt-1 font-serif text-2xl text-charcoal">{item.time}</p>
                </div>
                <div className="md:col-span-5">
                  <h3 className="font-serif text-3xl font-normal text-charcoal">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                    {item.venue}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {item.description}
                  </p>
                </div>
                <div className="md:col-span-4 flex flex-col md:items-end justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 border border-charcoal/15 bg-ivory px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-charcoal">
                    <Sparkles className="h-3 w-3 text-champagne" />
                    {item.attire}
                  </span>
                  {item.eventSlug && (
                    <button
                      type="button"
                      onClick={() => onJumpToEvent(item.eventSlug!)}
                      className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] uppercase tracking-[0.2em] text-champagne hover:text-charcoal"
                    >
                      See Photos <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VENUES & TEAM WITH REAL FUNCTION PHOTOS */}
      {concierge.length > 0 && (
        <section className="border-t border-charcoal/14 bg-ivory py-20 sm:py-26">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="mb-10">
              <div className="flex items-center gap-2 editorial-kicker text-champagne mb-3">
                <Award className="h-3.5 w-3.5" /> Wedding Credits
              </div>
              <MaskedHeading delay={0.05}>
                <h2 className="editorial-title text-4xl sm:text-5xl text-charcoal">
                  The People Who Built the Weekend
                </h2>
              </MaskedHeading>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              {concierge.map((c, idx) => {
                const fallbackImgs = [
                  "/images/wedding/palace-1.jpg",
                  "/images/wedding/sangeet-2.jpg",
                  "/images/wedding/reception-2.jpg",
                  "/images/wedding/haldi-2.jpg",
                ];
                const cardImg = c.imageUrl || fallbackImgs[idx % fallbackImgs.length];
                return (
                  <article
                    key={c.label}
                    className="group lux-card overflow-hidden flex flex-col justify-between h-full transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="relative aspect-[3/2] w-full overflow-hidden bg-beige">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cardImg}
                          alt={c.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                        <span className="absolute top-3 left-3 rounded-full bg-[#211D1A]/80 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#D6BC91]">
                          {c.label}
                        </span>
                      </div>

                      <div className="p-6">
                        <h3 className="font-serif text-2xl font-normal text-charcoal group-hover:text-burgundy transition-colors">
                          {c.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                          {c.detail}
                        </p>
                      </div>
                    </div>

                    {c.mapUrl && (
                      <div className="px-6 pb-6 pt-0">
                        <a
                          href={c.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-burgundy hover:text-champagne transition-colors"
                        >
                          Open Google Maps <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Lock, Menu, X } from "lucide-react";
import type { Studio, WeddingRecord } from "@/lib/types";
import { EditorialSectionHeader, RoseDivider } from "@/components/ui/EditorialPrimitives";
import AmbientEditorialBackground from "@/components/ui/AmbientEditorialBackground";
import {
  BlurText,
  FadeContent,
  StaggerItem,
} from "@/components/ui/EditorialMotion";
import Magnet from "@/components/react-bits/Magnet";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import {
  AnimatedCard,
  AnimatedCardMedia,
  AnimatedCardPart,
  AnimatedCounter,
} from "@/components/ui/MotionCards";

const CAPABILITIES = [
  {
    title: "Digital wedding invitations",
    detail:
      "Warm letterpress-inspired invitation spreads with live marriage elapsed timers or countdowns, venue maps, dress palettes, and one-tap anniversary calendar saves.",
  },
  {
    title: "Cinematic wedding galleries",
    detail:
      "Switch gracefully between editorial spreads, natural-aspect masonry, horizontal filmstrips, and numbered contact sheets — paired with a fullscreen zoom lightbox.",
  },
  {
    title: "Dark-room wedding films",
    detail:
      "A calm cinema screening suite built on deep espresso-black (#0F0D0C) with chapter markers, playback speed, volume, fullscreen, and ready for Mux or MP4 streams.",
  },
  {
    title: "Guest photo collection",
    detail:
      "Guests share candid phone moments directly to your wedding desk, waiting inside a private moderation queue until the studio approves them for the gallery.",
  },
  {
    title: "Private event access",
    detail:
      "Keep entire celebrations or intimate functions such as the After Party passphrase-protected with signed HttpOnly session cookies and Supabase RLS support.",
  },
  {
    title: "QR-based sharing",
    detail:
      "Generate crisp print-ready PNG QR cards for table tents, thank-you notes, and framed keepsakes — scoped either to the full wedding or a single function.",
  },
  {
    title: "Downloadable memories",
    detail:
      "Offer individual high-resolution downloads or complete event ZIP archives with studio-controlled permissions and automatic privacy enforcement.",
  },
  {
    title: "Wedding studio management",
    detail:
      "Multi-tenant workspace for creating client websites, uploading albums via drag and drop, reordering galleries, moderating submissions, and reviewing live engagement.",
  },
];

export default function PlatformLanding({
  weddings,
  studios,
}: {
  weddings: WeddingRecord[];
  studios: Studio[];
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("");

  useEffect(() => {
    const ids = ["previews", "editions", "craft", "studios"];
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0 }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const flagship =
    weddings.find((w) => w.slug === "arjun-weds-priya") ?? weddings[0];

  const previewEvents = useMemo(
    () => (flagship?.events ?? []).filter((e) => e.enabled).sort((a, b) => a.order - b.order),
    [flagship]
  );

  const [activePreviewSlug, setActivePreviewSlug] = useState<string>(
    previewEvents[0]?.slug || ""
  );

  const activePreviewEvent =
    previewEvents.find((e) => e.slug === activePreviewSlug) ?? previewEvents[0];

  const totals = useMemo(() => {
    return weddings.reduce(
      (acc, w) => ({
        events: acc.events + w.events.length,
        photos: acc.photos + w.photos.length,
        videos: acc.videos + w.videos.length,
        guestbook: acc.guestbook + w.guestbook.length,
      }),
      { events: 0, photos: 0, videos: 0, guestbook: 0 }
    );
  }, [weddings]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-ivory text-charcoal">
        {/* Sticky Editorial Header — steady height, zero backdrop-blur */}
        <header className="fixed top-0 left-0 right-0 z-40 h-[68px] flex items-center border-b border-rose-clay/55 bg-ivory/98">
          <div className="mx-auto w-full grid max-w-[1440px] grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:px-8 lg:px-12">
            <Link href="/" className="flex items-baseline gap-2.5 text-charcoal">
              <span className="font-serif text-[1.6rem] sm:text-[1.75rem] font-normal tracking-[0.04em]">
                ForEver<span className="italic text-champagne-dark">Memory</span>
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center justify-center gap-10 text-[12px] tracking-[0.06em] text-ink-muted"
            >
              {[
                { id: "previews", label: "Previews" },
                { id: "editions", label: "Editions" },
                { id: "craft", label: "Features" },
                { id: "studios", label: "Studios" },
              ].map((item) => {
                const active = activeNav === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`relative py-1 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne ${
                      active ? "text-charcoal font-medium" : "hover:text-charcoal"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="landingNavUnderline"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-champagne"
                      />
                    )}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center justify-end gap-2.5">
              <Link
                href="/studio"
                className="hidden sm:inline-flex items-center rounded-full border border-rose-clay px-4 py-2 text-[11px] font-medium tracking-[0.08em] text-charcoal hover:border-champagne transition-colors"
              >
                Studio Desk
              </Link>
              <Link
                href={`/${flagship?.slug || "arjun-weds-priya"}`}
                className="hidden sm:inline-flex lux-btn-primary btn-sheen px-5 py-2.5 text-[10px]"
              >
                Live Edition <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="inline-flex lg:hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-rose-clay text-charcoal"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#1E1916] px-7 py-7 text-[#FAF7F2] lg:hidden overflow-hidden"
            >
              <AmbientEditorialBackground variant="cinema" />
              <div className="relative z-10 flex items-center justify-between border-b border-[#D6C2B2]/20 pb-5">
                <span className="font-serif text-2xl tracking-[0.04em]">
                  ForEver<span className="italic text-[#DFC8A2]">Memory</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="cursor-pointer rounded-full border border-[#D6C2B2]/35 p-2 text-[#FAF7F2]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="relative z-10 flex flex-col gap-5 py-8">
                {[
                  { href: "#previews", label: "Interactive Previews" },
                  { href: "#editions", label: "Published Editions" },
                  { href: "#craft", label: "Platform Features" },
                  { href: "#studios", label: "Studio Plans" },
                ].map((item, idx) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-baseline justify-between border-b border-[#D6C2B2]/15 pb-3.5 font-serif text-3xl font-light text-[#FAF7F2] hover:text-[#DFC8A2]"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-xs text-[#FAF7F2]/40">0{idx + 1}</span>
                  </a>
                ))}
              </nav>
              <div className="relative z-10 flex flex-col gap-3">
                <Link
                  href={`/${flagship?.slug || "arjun-weds-priya"}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full bg-[#FAF7F2] py-3.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-[#1E1916]"
                >
                  Open Arjun &amp; Priya
                </Link>
                <Link
                  href="/studio"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full border border-[#D6C2B2]/40 py-3.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-[#FAF7F2]"
                >
                  Open Studio Desk
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CINEMATIC AMBIENT EDITORIAL HERO */}
        <section className="relative pt-20 sm:pt-24 bg-gradient-to-b from-ivory via-linen/35 to-linen/75 border-b border-rose-clay/55 overflow-hidden">
          <AmbientEditorialBackground variant="light" withMotes />

          <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-12 sm:py-18 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
              <div className="lg:col-span-6">
                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="text-[13px] tracking-[0.04em] text-champagne-dark"
                >
                  Digital Wedding Memories &amp; Studio Platform
                </motion.p>

                <BlurText
                  as="h1"
                  text="Wedding memories, preserved like a fine-art monograph."
                  delay={0.1}
                  step={0.08}
                  className="mt-4 font-serif text-[clamp(2.5rem,5.2vw,5rem)] font-light leading-[1.08] tracking-[-0.02em] text-charcoal"
                />

                <motion.div
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.85, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
                  className="origin-left my-7"
                >
                  <RoseDivider className="w-28" />
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.72, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-[54ch] text-sm sm:text-base leading-[1.75] text-ink-muted"
                >
                  ForEverMemory turns every wedding celebration into an intimate digital album — pairing curated galleries, dark-room films, private event access, QR keepsakes, and a calm studio workspace.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.72, delay: 0.72, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-9 flex flex-wrap items-center gap-3.5"
                >
                  <Magnet padding={44} magnetStrength={4} maxOffset={8} scale={1.03}>
                    <Link
                      href={`/${flagship?.slug || "arjun-weds-priya"}`}
                      className="lux-btn-primary btn-sheen group"
                    >
                      <span>Explore Arjun &amp; Priya</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Magnet>
                  <Link href="/studio" className="lux-btn-outline bg-ivory/75">
                    Open Studio
                  </Link>
                </motion.div>

                {/* Real platform figures with animated count-up */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.72, delay: 0.86, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-12 grid grid-cols-3 gap-6 border-t border-rose-clay/70 pt-6 max-w-md"
                >
                  <div>
                    <p className="font-serif text-3xl sm:text-4xl font-light text-charcoal">
                      <AnimatedCounter value={weddings.length} />
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">Live editions</p>
                  </div>
                  <div>
                    <p className="font-serif text-3xl sm:text-4xl font-light text-charcoal">
                      <AnimatedCounter value={totals.photos} />
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">Curated plates</p>
                  </div>
                  <div>
                    <p className="font-serif text-3xl sm:text-4xl font-light text-charcoal">
                      <AnimatedCounter value={studios.length} />
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">Partner studios</p>
                  </div>
                </motion.div>
              </div>

              {/* Clean, Natural Hero Photograph — Zero Effects, Zero Tilt, Zero Parallax, Zero Hover Distortion */}
              <div className="lg:col-span-6 relative pb-6 sm:pb-10">
                <Link
                  href={`/${flagship?.slug || "arjun-weds-priya"}`}
                  className="block bg-pure p-3 sm:p-4 border border-rose-clay/80"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-linen">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={flagship?.heroImage || "/images/wedding/hero-palace.jpg"}
                      alt={
                        flagship
                          ? `${flagship.coupleDisplay} at ${flagship.venue}`
                          : "Flagship wedding photograph"
                      }
                      fetchPriority="high"
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-3 px-0.5 text-[11px] text-ink-muted">
                    <span className="font-serif italic text-base text-charcoal">
                      {flagship?.coupleDisplay || "Arjun & Priya"}
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.12em] text-champagne-dark">
                      {flagship?.displayDate || "18 February 2026"}
                    </span>
                  </div>
                </Link>

                {/* Static Companion Portrait — Clean Framing */}
                <div className="hidden sm:block absolute bottom-0 -left-6 z-10 w-40 bg-pure p-2 border border-rose-clay/90">
                  <div className="aspect-[3/4] overflow-hidden bg-linen">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/wedding/ceremony-1.jpg"
                      alt="Wedding ceremony portrait"
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-ink-muted text-center">
                    Hyderabad · 2026
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GENUINE INTERACTIVE PLATFORM PREVIEWS */}
        <section id="previews" className="relative py-20 sm:py-28 scroll-mt-20 overflow-hidden">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <FadeContent>
              <EditorialSectionHeader
                eyebrow="Live platform previews"
                title="Two experiences, one archive."
                description="Step directly into the live flagship wedding edition or inspect the real-time studio workspace powered by the same underlying database."
              />
            </FadeContent>

            {/* Preview 1: Flagship Wedding Interactive Event Preview */}
            {flagship && (
              <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-rose-clay/65 pt-12">
                <FadeContent className="lg:col-span-7" delay={0.08}>
                  <div className="bg-pure p-3 sm:p-4 border border-rose-clay/80 shadow-[0_22px_54px_-22px_rgba(30,25,22,0.14)] transition-transform duration-500 ease-out hover:-translate-y-0.5">
                    <div className="relative aspect-[16/10] overflow-hidden bg-linen">
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={activePreviewEvent?.id || flagship.id}
                          src={activePreviewEvent?.coverImage || flagship.heroImage}
                          alt={activePreviewEvent?.name || flagship.coupleDisplay}
                          initial={{ opacity: 0.35, scale: 1.04 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0.35 }}
                          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full w-full object-cover"
                        />
                      </AnimatePresence>
                      {activePreviewEvent?.privacyMode === "private" && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E1916]/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#FAF7F2]">
                          <Lock className="h-3 w-3 text-[#DFC8A2]" /> Passphrase Protected
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                      <div>
                        <p className="font-serif text-2xl text-charcoal">
                          {activePreviewEvent?.name || flagship.coupleDisplay}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {activePreviewEvent?.displayDate} · {activePreviewEvent?.venue}
                        </p>
                      </div>
                      <Link
                        href={`/${flagship.slug}${
                          activePreviewEvent ? `?event=${activePreviewEvent.slug}` : ""
                        }`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-champagne-dark hover:text-charcoal transition-colors"
                      >
                        Open Chapter <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </FadeContent>

                <FadeContent className="lg:col-span-5" delay={0.16}>
                  <p className="text-[12px] tracking-[0.04em] text-champagne-dark">
                    Couple experience
                  </p>
                  <h3 className="mt-2 font-serif text-4xl font-light text-charcoal">
                    {flagship.coupleDisplay}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    Browse the real functions inside /{flagship.slug}. Select a chapter to preview its cover photograph and open it directly in the live archive.
                  </p>

                  {/* Real Event Selector */}
                  <div className="mt-7 flex flex-wrap gap-2">
                    {previewEvents.map((ev) => {
                      const active = ev.slug === activePreviewEvent?.slug;
                      const count = flagship.photos.filter((p) => p.eventSlug === ev.slug).length;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setActivePreviewSlug(ev.slug)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] transition-all duration-200 ${
                            active
                              ? "border-espresso bg-espresso text-[#FAF7F2] scale-[1.03]"
                              : "border-rose-clay bg-pure text-ink-muted hover:border-champagne hover:text-charcoal"
                          }`}
                        >
                          {ev.privacyMode === "private" && <Lock className="h-3 w-3" />}
                          <span>{ev.name}</span>
                          <span className="font-mono text-[10px] opacity-65">{count}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Magnet padding={36} magnetStrength={4} maxOffset={6}>
                      <Link
                        href={`/${flagship.slug}`}
                        className="lux-btn-primary btn-sheen"
                      >
                        Visit /{flagship.slug} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Magnet>
                  </div>
                </FadeContent>
              </div>
            )}

            {/* Preview 2: ForEverMemory Studio Workspace (SpotlightCard interactive sweep!) */}
            <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-rose-clay/65 pt-12">
              <FadeContent className="lg:col-span-5 lg:order-1 order-2" delay={0.08}>
                <p className="text-[12px] tracking-[0.04em] text-champagne-dark">
                  Studio operations
                </p>
                <h3 className="mt-2 font-serif text-4xl font-light text-charcoal">
                  ForEverMemory Studio
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  A serene workspace for photography teams to manage client websites, control privacy passphrases, upload curated collections, moderate guest photos, and download QR cards or ZIP archives.
                </p>

                <dl className="mt-7 grid grid-cols-2 gap-y-5 gap-x-6 border-y border-rose-clay/65 py-5">
                  <div>
                    <dt className="text-[11px] text-ink-muted">Published weddings</dt>
                    <dd className="mt-1 font-serif text-3xl font-light text-charcoal">
                      <AnimatedCounter value={weddings.length} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Wedding events</dt>
                    <dd className="mt-1 font-serif text-3xl font-light text-charcoal">
                      <AnimatedCounter value={totals.events} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Photographs stored</dt>
                    <dd className="mt-1 font-serif text-3xl font-light text-charcoal">
                      <AnimatedCounter value={totals.photos} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Wedding films</dt>
                    <dd className="mt-1 font-serif text-3xl font-light text-charcoal">
                      <AnimatedCounter value={totals.videos} />
                    </dd>
                  </div>
                </dl>

                <div className="mt-8">
                  <Link href="/studio" className="lux-btn-primary btn-sheen">
                    Open Studio <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </FadeContent>

              <FadeContent className="lg:col-span-7 lg:order-2 order-1" delay={0.14}>
                <SpotlightCard
                  theme="light"
                  spotlightColor="#B8935A"
                  intensity={0.34}
                  borderGlow={0.75}
                  spotlightSize={380}
                  className="!rounded-[2px] border border-rose-clay/80 !bg-linen/75 !p-5 sm:!p-8"
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between border-b border-rose-clay/70 pb-4">
                      <div>
                        <p className="font-serif text-2xl text-charcoal">Live Editions Ledger</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          Real-time records synced from the platform database
                        </p>
                      </div>
                      <Link
                        href="/studio"
                        className="font-mono text-[10px] uppercase tracking-[0.16em] text-champagne-dark hover:text-charcoal"
                      >
                        /studio →
                      </Link>
                    </div>

                    <div className="overflow-x-auto mt-2">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-rose-clay/65 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                            <th className="py-3 pr-4">Couple</th>
                            <th className="py-3 pr-4 hidden sm:table-cell">Date</th>
                            <th className="py-3 pr-4">Events</th>
                            <th className="py-3 pr-4">Photos</th>
                            <th className="py-3 text-right">Route</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rose-clay/50 text-sm">
                          {weddings.map((w) => (
                            <tr key={w.id} className="hover:bg-ivory/65 transition-colors">
                              <td className="py-3.5 pr-4 font-serif text-lg text-charcoal">
                                {w.coupleDisplay}
                              </td>
                              <td className="py-3.5 pr-4 text-xs text-ink-muted hidden sm:table-cell">
                                {w.displayDate}
                              </td>
                              <td className="py-3.5 pr-4 font-mono text-xs text-charcoal tabular-nums">
                                {w.events.length}
                              </td>
                              <td className="py-3.5 pr-4 font-mono text-xs text-charcoal tabular-nums">
                                {w.photos.length}
                              </td>
                              <td className="py-3.5 text-right">
                                <Link
                                  href={`/${w.slug}`}
                                  className="inline-flex items-center gap-1 font-mono text-[10px] text-champagne-dark hover:text-charcoal"
                                >
                                  /{w.slug} <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </SpotlightCard>
              </FadeContent>
            </div>
          </div>
        </section>

        {/* Published Editions — Staggered 3D Tilted Gallery Row */}
        <section
          id="editions"
          className="relative border-y border-rose-clay/60 bg-linen/55 py-20 sm:py-28 scroll-mt-20 overflow-hidden"
        >
          <AmbientEditorialBackground variant="warm" withMotes={false} />
          <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <FadeContent className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-rose-clay/70">
              <EditorialSectionHeader
                eyebrow="Selected works"
                title="Published editions."
              />
              <p className="max-w-md text-sm leading-relaxed text-ink-muted">
                Each wedding lives on its own private or public URL with bespoke palettes, event chapters, guest wishes, and download rules.
              </p>
            </FadeContent>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-7 items-stretch">
              {weddings.map((w, idx) => {
                const colSpan =
                  idx === 0
                    ? "md:col-span-6 lg:col-span-6"
                    : "md:col-span-6 lg:col-span-3";
                const aspect =
                  idx === 0 ? "aspect-[16/10]" : "aspect-[4/5] md:aspect-[16/10] lg:aspect-[4/5]";
                return (
                  <AnimatedCard
                    key={w.id}
                    index={idx}
                    interactive
                    className={colSpan}
                  >
                    <Link
                      href={`/${w.slug}`}
                      className="group h-full flex flex-col bg-pure p-3 sm:p-4 border border-rose-clay/70 hover:border-champagne transition-colors"
                    >
                      <AnimatedCardMedia className={`relative w-full bg-linen ${aspect}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={w.heroImage}
                          alt={w.coupleDisplay}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                      </AnimatedCardMedia>
                      <div className="mt-4 flex-1 flex flex-col justify-between px-0.5 pb-1">
                        <div>
                          <AnimatedCardPart>
                            <p className="font-mono text-[10px] tracking-[0.14em] text-champagne-dark">
                              {w.displayDate}
                            </p>
                          </AnimatedCardPart>
                          <AnimatedCardPart>
                            <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-light text-charcoal group-hover:text-champagne-dark transition-colors">
                              {w.coupleDisplay}
                            </h3>
                          </AnimatedCardPart>
                          <AnimatedCardPart>
                            <p className="mt-1 text-xs text-ink-muted">{w.venue}, {w.location}</p>
                          </AnimatedCardPart>
                        </div>
                        <AnimatedCardPart className="mt-4 pt-3 border-t border-rose-clay/45 flex items-center justify-between font-mono text-[10px] text-ink-muted">
                          <span>{w.photos.length} photos · {w.events.length} events</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-champagne-dark transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </AnimatedCardPart>
                      </div>
                    </Link>
                  </AnimatedCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* Platform Features — Staggered Editorial Index */}
        <section id="craft" className="py-20 sm:py-28 scroll-mt-20">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
              <FadeContent className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
                <EditorialSectionHeader
                  eyebrow="What's inside"
                  title="Crafted for heirloom storytelling."
                  description="Every capability in ForEverMemory serves the photographs, the films, and the families who revisit them years after the wedding."
                />
              </FadeContent>

              <div className="lg:col-span-8 divide-y divide-rose-clay/70 border-y border-rose-clay/70">
                {CAPABILITIES.map((item, idx) => (
                  <StaggerItem key={item.title} index={idx}>
                    <article className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-8 py-7 items-baseline transition-colors hover:bg-linen/35 px-2 -mx-2">
                      <h3 className="sm:col-span-5 font-serif text-2xl sm:text-[1.75rem] font-normal text-charcoal leading-snug">
                        {item.title}
                      </h3>
                      <p className="sm:col-span-7 text-sm leading-[1.72] text-ink-muted max-w-[60ch]">
                        {item.detail}
                      </p>
                    </article>
                  </StaggerItem>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Studio Licensing */}
        <section
          id="studios"
          className="border-t border-rose-clay/65 bg-linen/45 py-20 sm:py-28 scroll-mt-20"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <FadeContent>
              <EditorialSectionHeader
                align="center"
                eyebrow="For photography studios"
                title="Thoughtful plans for every scale."
              />
            </FadeContent>

            <div className="mt-14 grid grid-cols-1 md:grid-cols-3 border border-rose-clay/75 bg-ivory divide-y md:divide-y-0 md:divide-x divide-rose-clay/75">
              {[
                {
                  name: "Atelier",
                  price: "₹4,999",
                  unit: "/ month",
                  desc: "Boutique studios delivering up to 15 client weddings each year.",
                  items: [
                    "15 active client editions",
                    "Editorial, masonry & filmstrip galleries",
                    "Guestbook, QR cards & print layout",
                    "Studio colophon credit",
                  ],
                },
                {
                  name: "Signature",
                  price: "₹11,999",
                  unit: "/ month",
                  featured: true,
                  desc: "Destination studios crafting complete photo and film archives.",
                  items: [
                    "Unlimited client editions",
                    "Custom domain per couple",
                    "Dark-room cinema & private vaults",
                    "Guest moderation queue & ZIPs",
                    "Find My Photos biometric search",
                  ],
                },
                {
                  name: "Enterprise",
                  price: "Custom",
                  unit: "white-label",
                  desc: "Multi-city collectives requiring dedicated cloud storage.",
                  items: [
                    "Multi-seat studio RBAC roles",
                    "Dedicated R2 & Mux buckets",
                    "White-label branding",
                    "Priority migration support",
                  ],
                },
              ].map((plan, idx) => (
                <AnimatedCard
                  key={plan.name}
                  index={idx}
                  className={`h-full flex flex-col justify-between p-8 sm:p-10 transition-colors ${
                    plan.featured ? "bg-pure ring-1 ring-inset ring-champagne/40" : "hover:bg-pure/45"
                  }`}
                >
                  <div className="flex flex-col h-full justify-between">
                    <div>
                      <AnimatedCardPart className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-champagne-dark">
                          {plan.name}
                        </p>
                        {plan.featured && (
                          <span className="text-[10px] font-medium tracking-[0.08em] text-champagne-dark">
                            Most chosen
                          </span>
                        )}
                      </AnimatedCardPart>
                      <AnimatedCardPart className="mt-5 flex items-baseline gap-2">
                        <span className="font-serif text-5xl font-light text-charcoal">
                          {plan.price}
                        </span>
                        <span className="text-xs text-ink-muted">{plan.unit}</span>
                      </AnimatedCardPart>
                      <AnimatedCardPart>
                        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                          {plan.desc}
                        </p>
                      </AnimatedCardPart>
                      <RoseDivider className="my-6" />
                      <AnimatedCardPart>
                        <ul className="space-y-2.5 text-sm text-charcoal/85">
                          {plan.items.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1 w-1 rounded-full bg-champagne shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </AnimatedCardPart>
                    </div>

                    <AnimatedCardPart>
                      <Link
                        href="/studio"
                        className={`mt-9 block w-full text-center ${
                          plan.featured ? "lux-btn-primary btn-sheen" : "lux-btn-outline"
                        }`}
                      >
                        Open Studio
                      </Link>
                    </AnimatedCardPart>
                  </div>
                </AnimatedCard>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Emotional CTA with Ambient Drifting Light & Motes */}
        <section className="relative py-24 sm:py-36 px-5 sm:px-8 border-t border-rose-clay/65 text-center overflow-hidden bg-gradient-to-b from-ivory to-linen/65">
          <AmbientEditorialBackground variant="warm" withMotes />
          <FadeContent className="relative z-10 mx-auto max-w-3xl">
            <p className="text-[13px] tracking-[0.04em] text-champagne-dark">
              Built to endure beyond the weekend
            </p>
            <h2 className="mt-4 font-serif text-4xl sm:text-6xl font-light leading-[1.06] tracking-[-0.02em] text-charcoal">
              Give every wedding a quiet, permanent home.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-ink-muted">
              Long after the marigolds fade and the music quiets, family and friends return to one calm place to relive the smiles, the vows, and the films.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
              <Magnet padding={44} magnetStrength={4} maxOffset={8} scale={1.03}>
                <Link
                  href={`/${flagship?.slug || "arjun-weds-priya"}`}
                  className="lux-btn-primary btn-sheen"
                >
                  Explore Arjun &amp; Priya <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Magnet>
              <Link href="/studio" className="lux-btn-outline bg-ivory/80">
                Open Studio
              </Link>
            </div>
          </FadeContent>
        </section>

        {/* Espresso Colophon Footer */}
        <footer className="bg-[#1E1916] text-[#FAF7F2] py-16 px-5 sm:px-8 border-t border-[#D6C2B2]/18">
          <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <p className="font-serif text-2xl sm:text-3xl font-light tracking-[0.06em]">
                ForEver<span className="italic text-[#DFC8A2]">Memory</span>
              </p>
              <p className="text-xs text-[#FAF7F2]/55 mt-1">
                {studios.length} partner studios · {weddings.length} published editions
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-7 text-[11px] uppercase tracking-[0.18em] text-[#FAF7F2]/75">
              <Link href="/arjun-weds-priya" className="hover:text-[#DFC8A2] transition-colors">
                Arjun &amp; Priya
              </Link>
              <Link href="/studio" className="hover:text-[#DFC8A2] transition-colors">
                Studio Desk
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Camera, Film, Globe, Lock, QrCode, ScanFace } from "lucide-react";
import type { Studio, WeddingRecord } from "@/lib/types";

export default function PlatformLanding({
  weddings,
  studios,
}: {
  weddings: WeddingRecord[];
  studios: Studio[];
}) {
  const flagship =
    weddings.find((w) => w.slug === "arjun-weds-priya") ?? weddings[0];

  return (
    <div className="min-h-screen paper-surface text-charcoal">
      {/* Unified Symmetric Header */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-hairline bg-ivory/98">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:px-8 lg:px-12 py-3.5">
          <Link href="/" className="flex items-center gap-3">
            <span className="font-serif text-2xl sm:text-[1.75rem] font-normal tracking-[0.16em] text-charcoal">
              FOREVER
            </span>
          </Link>

          <nav className="hidden lg:flex items-center justify-center gap-9 text-[11px] font-medium uppercase tracking-[0.22em] text-ink-muted">
            <a href="#showcase" className="hover:text-charcoal transition-colors">
              Editions
            </a>
            <a href="#capabilities" className="hover:text-charcoal transition-colors">
              Craft
            </a>
            <a href="#plans" className="hover:text-charcoal transition-colors">
              Studios
            </a>
          </nav>

          <div className="flex items-center justify-end gap-2.5">
            <Link
              href="/studio"
              className="hidden sm:inline-flex items-center rounded-full border border-hairline bg-pure px-4 py-2 text-[10px] font-medium uppercase tracking-[0.2em] text-charcoal hover:border-champagne hover:text-burgundy transition-colors"
            >
              Studio Desk
            </Link>
            <Link
              href={`/${flagship?.slug || "arjun-weds-priya"}`}
              className="lux-btn-primary btn-sheen px-5 py-2.5 text-[10px]"
            >
              Live Edition <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Split Cover Hero */}
      <section className="pt-20 gradient-rose-mist border-b border-hairline">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <p className="editorial-kicker text-champagne-dark">
                For Luxury Wedding Photography Studios
              </p>
              <h1 className="mt-4 font-serif text-5xl sm:text-7xl lg:text-[6.2rem] font-light leading-[0.94] tracking-[-0.02em] text-charcoal">
                Deliver weddings like a{" "}
                <span className="italic text-burgundy">printed monograph,</span>{" "}
                not a cloud folder.
              </h1>
              <p className="mt-6 max-w-xl text-sm sm:text-base leading-relaxed text-ink-muted">
                Every couple receives a dedicated URL with art-directed galleries, a 4K film theater, on-device biometric photo finding, keepsake album ordering, wedding soundtrack voting, QR cards, and a private studio dashboard.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link
                  href={`/${flagship?.slug || "arjun-weds-priya"}`}
                  className="lux-btn-primary btn-sheen group"
                >
                  <span>View Arjun &amp; Priya</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link href="/studio" className="lux-btn-outline">
                  Open Studio Desk
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Link
                href={`/${flagship?.slug || "arjun-weds-priya"}`}
                className="group block lux-card-elevated p-3.5 sm:p-4"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-beige gpu-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/wedding/hero-palace.jpg"
                    alt="Arjun and Priya at Taj Falaknuma Palace"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-3.5 flex items-center justify-between px-0.5 text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                  <span>Edition 01 · Arjun &amp; Priya</span>
                  <span className="text-champagne-dark">HYD · Feb 2026</span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Published Editions */}
      <section id="showcase" className="py-24 sm:py-32">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-hairline">
            <div>
              <p className="editorial-kicker text-champagne-dark">
                Multi-Tenant Archive
              </p>
              <h2 className="mt-3 editorial-title text-5xl sm:text-6xl text-charcoal">
                Published Editions
              </h2>
            </div>
            <p className="max-w-md text-sm text-ink-muted leading-relaxed">
              Manage every client wedding independently with custom domains, privacy passphrases, download rules, and bespoke branding.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-7">
            {weddings.map((w, idx) => (
              <Link
                key={w.id}
                href={`/${w.slug}`}
                className="group flex flex-col lux-card p-3.5 hover:border-[#B89A67]/60"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] bg-beige gpu-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={w.heroImage}
                    alt={w.coupleDisplay}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute top-3 left-3 rounded-sm bg-[#FAF7F0]/95 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#211D1A]">
                    Ed. 0{idx + 1}
                  </span>
                </div>
                <div className="px-1 pt-4 pb-1 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-3xl font-normal text-charcoal group-hover:text-burgundy transition-colors">
                      {w.coupleDisplay}
                    </h3>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                      {w.displayDate} · {w.location}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-hairline flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-champagne-dark">
                    <span>/{w.slug}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section
        id="capabilities"
        className="border-y border-hairline gradient-ivory-beige py-24 sm:py-32"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl">
            <p className="editorial-kicker text-champagne-dark">What Studios Get</p>
            <h2 className="mt-3 editorial-title text-5xl sm:text-6xl text-charcoal">
              Crafted for Modern Studios
            </h2>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Camera,
                title: "Exhibition Galleries & Wall",
                body: "Spread, Masonry, Horizontal Filmstrip, and numbered Contact Sheet Index views with museum matting, search, and Lightbox slideshow.",
              },
              {
                icon: ScanFace,
                title: "Find Your Photos (Biometric)",
                body: "Local neural face recognition (TinyFaceDetector + ResNet-34 128-D embeddings) with shared vector caching for fast, private guest searches.",
              },
              {
                icon: Film,
                title: "4K Wedding Film Theater",
                body: "Private screening room with chapter ticks, hover time previews, volume, speed control, fullscreen, and Mux / R2 streaming readiness.",
              },
              {
                icon: Lock,
                title: "Private Event Vaults",
                body: "Public, unlisted, or passphrase-protected weddings and event albums backed by Supabase Row-Level Security migrations.",
              },
              {
                icon: QrCode,
                title: "QR Cards & ZIP Archives",
                body: "Print-ready QR PNG generator, WhatsApp-ready Open Graph previews, and streamed event ZIP archive downloads.",
              },
              {
                icon: Globe,
                title: "Multi-Tenant Studio Desk",
                body: "Create and edit client weddings, drag-and-drop multi-image uploads, reorder galleries, moderate guest uploads, and track engagement.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="lux-card p-8 sm:p-9">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-beige text-burgundy">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="mt-5 font-serif text-2xl sm:text-3xl font-normal text-charcoal">
                    {feat.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {feat.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Licensing */}
      <section id="plans" className="py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="editorial-kicker text-champagne-dark">Studio Licensing</p>
            <h2 className="mt-3 editorial-title text-5xl sm:text-6xl text-charcoal">
              Plans for Photography Studios
            </h2>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
            {[
              {
                name: "Atelier",
                price: "₹4,999",
                unit: "/ month",
                desc: "Boutique studios delivering up to 15 weddings a year.",
                items: [
                  "15 active client editions",
                  "All gallery views & Lightbox",
                  "Find Your Photos, Guestbook & QR",
                  "Studio colophon credit",
                ],
              },
              {
                name: "Signature",
                price: "₹11,999",
                unit: "/ month",
                featured: true,
                desc: "Destination studios running full photo + film archives.",
                items: [
                  "Unlimited client editions",
                  "Custom domain per couple",
                  "4K theater + private event locks",
                  "Guest moderation vault & ZIPs",
                  "Wedding Soundtrack & analytics",
                ],
              },
              {
                name: "Enterprise",
                price: "Custom",
                unit: "white-label",
                desc: "Multi-city collectives requiring dedicated cloud storage.",
                items: [
                  "Multi-seat RBAC roles",
                  "Dedicated R2 & Mux buckets",
                  "White-label branding",
                  "Priority migration support",
                ],
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-[2px] p-8 sm:p-9 ${
                  plan.featured
                    ? "gradient-burgundy-noir text-[#FAF7F0] border border-[#D6BC91]/40 shadow-[0_26px_64px_-20px_rgba(69,30,44,0.45)]"
                    : "lux-card text-charcoal"
                }`}
              >
                <div>
                  <p
                    className={`editorial-kicker ${
                      plan.featured ? "text-[#D6BC91]" : "text-champagne-dark"
                    }`}
                  >
                    {plan.name}
                  </p>
                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="font-serif text-5xl font-light">{plan.price}</span>
                    <span className="text-xs opacity-65">{plan.unit}</span>
                  </div>
                  <p className="mt-3 text-sm opacity-78 leading-relaxed">{plan.desc}</p>
                  <ul className="mt-6 space-y-2.5 text-sm border-t border-current/15 pt-6">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-center gap-2.5 opacity-90">
                        <span className="h-1 w-1 rounded-full bg-[#D6BC91]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/studio"
                  className={`mt-9 block w-full rounded-full py-3.5 text-center text-[11px] font-medium uppercase tracking-[0.22em] transition-colors ${
                    plan.featured
                      ? "bg-[#FAF7F0] text-[#211D1A] hover:bg-[#D6BC91]"
                      : "border border-hairline text-charcoal hover:border-[#451E2C] hover:bg-[#451E2C] hover:text-[#FAF7F0]"
                  }`}
                >
                  Open Studio Trial
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Colophon Footer */}
      <footer className="gradient-burgundy-noir text-[#FAF7F0] py-16 px-5 sm:px-8 border-t border-[#D6BC91]/20">
        <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="font-serif text-3xl font-light tracking-[0.18em]">FOREVER</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#FAF7F0]/60 mt-1">
              {studios.length} partner studios · Multi-tenant wedding editions
            </p>
          </div>
          <div className="flex items-center gap-7 text-[11px] uppercase tracking-[0.22em] text-[#FAF7F0]/75">
            <Link href="/arjun-weds-priya" className="hover:text-[#D6BC91] transition-colors">
              Arjun &amp; Priya
            </Link>
            <Link href="/studio" className="hover:text-[#D6BC91] transition-colors">
              Studio Desk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

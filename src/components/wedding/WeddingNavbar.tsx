"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, ScanFace, Share2, X } from "lucide-react";
import AudioAmbience from "@/components/AudioAmbience";

const NAV_ITEMS = [
  { id: "deck", label: "Highlights" },
  { id: "events", label: "Functions" },
  { id: "films", label: "Videos" },
  { id: "story", label: "Our Story" },
  { id: "share-memories", label: "Wishes" },
];

export default function WeddingNavbar({
  monogram,
  coupleDisplay,
  favoritesCount,
  activeSection = "hero",
  onShare,
  onOpenFavorites,
  onOpenFindMe,
  onReplayIntro,
}: {
  monogram: string;
  coupleDisplay: string;
  favoritesCount: number;
  activeSection?: string;
  onShare: () => void;
  onOpenFavorites: () => void;
  onOpenFindMe: () => void;
  onReplayIntro: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => {
    let rafId = 0;
    lastYRef.current = window.scrollY;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastYRef.current;
        const nextScrolled = y > 56;
        setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
        // Hide smoothly when scrolling down past hero top; reveal immediately on any upward scroll
        if (y < 120) {
          setHidden((prev) => (prev ? false : prev));
        } else if (delta > 12) {
          setHidden((prev) => (prev ? prev : true));
        } else if (delta < -10) {
          setHidden((prev) => (prev ? false : prev));
        }
        lastYRef.current = y;
        rafId = 0;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const navigateTo = (id: string) => {
    setMobileOpen(false);
    setHidden(false);
    if (id === "hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 h-[68px] flex items-center transform-gpu transition-colors duration-300 ease-out ${
          hidden && !mobileOpen ? "-translate-y-full" : "translate-y-0"
        } ${
          scrolled
            ? "border-b border-rose-clay/65 bg-ivory/98 shadow-[0_6px_20px_-16px_rgba(30,25,22,0.18)]"
            : "bg-gradient-to-b from-[#0F0D0C]/58 to-transparent text-[#FAF7F2]"
        }`}
        style={{ transitionProperty: "transform, background-color, border-color, box-shadow" }}
      >
        <div className="mx-auto w-full grid max-w-[1440px] grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:px-8 lg:px-12">
          {/* Left: Clean Editorial Monogram */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={onReplayIntro}
              title="Replay intro"
              className="group flex items-center gap-2.5 cursor-pointer text-left"
            >
              <span
                className={`font-serif text-xl sm:text-[1.45rem] font-normal tracking-[0.16em] transition-colors ${
                  scrolled
                    ? "text-charcoal group-hover:text-burgundy"
                    : "text-[#FAF7F0] group-hover:text-[#D6BC91]"
                }`}
              >
                {monogram}
              </span>
              <span
                className={`hidden xl:inline-block h-3 w-px transition-colors ${
                  scrolled ? "bg-hairline" : "bg-white/25"
                }`}
              />
              <span
                className={`hidden xl:inline-block text-[10px] font-medium uppercase tracking-[0.26em] ${
                  scrolled ? "text-ink-muted" : "text-[#FAF7F0]/75"
                }`}
              >
                Forever
              </span>
            </button>
          </div>

          {/* Center: Mathematically Centered Navigation Links */}
          <nav
            aria-label="Wedding navigation"
            className="hidden lg:flex items-center justify-center gap-9"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                activeSection === item.id ||
                (item.id === "story" && activeSection === "timeline");
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative cursor-pointer py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] transition-colors ${
                    scrolled
                      ? active
                        ? "text-charcoal"
                        : "text-ink-muted hover:text-charcoal"
                      : active
                      ? "text-[#FAF7F0]"
                      : "text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="navActiveUnderline"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      className={`absolute bottom-0 left-0 right-0 h-[1.5px] ${
                        scrolled ? "bg-champagne" : "bg-[#D6BC91]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Clean, Uniform-Height Utility Actions */}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onOpenFindMe}
              aria-label="Find your photos"
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors ${
                scrolled
                  ? "border-hairline bg-pure text-charcoal hover:border-champagne hover:text-burgundy"
                  : "border-white/30 bg-black/25 text-[#FAF7F0] hover:bg-[#FAF7F0] hover:text-[#211D1A]"
              }`}
            >
              <ScanFace className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Find Me</span>
            </button>

            <div className="hidden md:flex items-center">
              <AudioAmbience variant={scrolled ? "light" : "dark"} label={false} />
            </div>

            <button
              type="button"
              onClick={onOpenFavorites}
              aria-label={`Favorites (${favoritesCount})`}
              className={`relative inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] transition-colors ${
                scrolled
                  ? "border-hairline bg-pure text-charcoal hover:border-champagne"
                  : "border-white/30 bg-black/25 text-[#FAF7F0] hover:border-white"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  favoritesCount > 0 ? "fill-muted-rose text-muted-rose" : ""
                }`}
              />
              {favoritesCount > 0 && <span className="text-[10px]">{favoritesCount}</span>}
            </button>

            <button
              type="button"
              onClick={onShare}
              aria-label="Share wedding website"
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors ${
                scrolled
                  ? "bg-[#1E1916] text-[#FAF7F2] hover:bg-[#302721]"
                  : "bg-[#FAF7F2] text-[#1E1916] hover:bg-[#DFC8A2]"
              }`}
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className={`lg:hidden inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border ${
                scrolled
                  ? "border-hairline text-charcoal"
                  : "border-white/35 text-[#FAF7F0]"
              }`}
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Editorial Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Wedding navigation menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#1E1916] px-8 py-8 text-[#FAF7F2] lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-white/12 pb-5">
              <div>
                <p className="font-serif text-2xl">{coupleDisplay}</p>
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#D6BC91] mt-1">
                  Wedding Archive · Feb 2026
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-full border border-white/25 p-2.5 text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-5 py-8">
              <button
                type="button"
                onClick={() => navigateTo("hero")}
                className="flex items-baseline justify-between border-b border-white/10 pb-3 text-left font-serif text-4xl font-light text-[#FAF7F0] hover:text-[#D6BC91]"
              >
                <span>Home</span>
                <span className="font-mono text-xs text-white/40">01</span>
              </button>
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className="flex items-baseline justify-between border-b border-white/10 pb-3 text-left font-serif text-4xl font-light text-[#FAF7F0] hover:text-[#D6BC91]"
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-xs text-white/40">0{idx + 2}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenFindMe();
                }}
                className="mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-[#D6BC91] py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#211D1A]"
              >
                <ScanFace className="h-4 w-4" /> Find Your Photos
              </button>
            </nav>

            <div className="flex items-center justify-between border-t border-white/12 pt-5">
              <AudioAmbience variant="dark" />
              <Link
                href="/"
                className="text-[11px] uppercase tracking-[0.22em] text-[#D6BC91] hover:underline"
              >
                Platform Home
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

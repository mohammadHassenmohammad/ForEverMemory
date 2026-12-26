"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Info,
  Pause,
  Play,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PhotoItem } from "@/lib/types";
import { shareContent, triggerDownload } from "@/lib/utils";

export default function Lightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
  isFavorite,
  onToggleFavorite,
  allowDownloads,
  coupleDisplay,
  onTrack,
}: {
  photos: PhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  allowDownloads: boolean;
  coupleDisplay: string;
  onTrack?: (type: "download" | "share" | "favorite", label: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [slideshow, setSlideshow] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const photo = activeIndex !== null ? photos[activeIndex] : null;

  const goNext = () => {
    if (activeIndex === null || photos.length === 0) return;
    setZoom(1);
    onChangeIndex((activeIndex + 1) % photos.length);
  };

  const goPrev = () => {
    if (activeIndex === null || photos.length === 0) return;
    setZoom(1);
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  };

  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === " ") {
        e.preventDefault();
        setSlideshow((s) => !s);
      }
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(2.5, z + 0.5));
      if (e.key === "-") setZoom((z) => Math.max(1, z - 0.5));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, photos.length]);

  useEffect(() => {
    if (!slideshow || activeIndex === null) return;
    const id = window.setInterval(() => {
      setZoom(1);
      onChangeIndex((activeIndex + 1) % photos.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [slideshow, activeIndex, photos.length, onChangeIndex]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const handleDownload = async () => {
    if (!photo) return;
    await triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
    onTrack?.("download", photo.title);
    showNotice("Saving high-resolution photograph");
  };

  const handleShare = async () => {
    if (!photo) return;
    const res = await shareContent({
      title: `${photo.title} · ${coupleDisplay}`,
      text: photo.caption || `A cherished moment from ${coupleDisplay}`,
      url: `${window.location.origin}${window.location.pathname}?event=${photo.eventSlug}&photo=${photo.id}`,
    });
    onTrack?.("share", photo.title);
    if (res === "copied") showNotice("Photo link copied");
  };

  return (
    <AnimatePresence>
      {photo && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={photo.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-[80] flex flex-col bg-[#140E11]/98 text-[#FAF7F0]"
        >
          {/* Slideshow progress bar */}
          {slideshow && (
            <motion.div
              key={photo.id}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 3.6, ease: "linear" }}
              className="absolute top-0 left-0 right-0 h-0.5 origin-left bg-champagne z-20"
            />
          )}

          {/* Top Toolbar */}
          <div className="relative z-10 flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.24em] text-champagne-light">
                {activeIndex + 1} / {photos.length} · {photo.eventSlug.replace(/-/g, " ")}
              </p>
              <p className="truncate font-serif text-lg sm:text-xl text-white">
                {photo.title}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => (z > 1 ? 1 : 1.75))}
                aria-label={zoom > 1 ? "Reset zoom" : "Zoom in"}
                className="cursor-pointer rounded-full border border-white/15 p-2 text-white/85 hover:border-champagne hover:text-champagne-light"
              >
                {zoom > 1 ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSlideshow((s) => !s)}
                aria-label={slideshow ? "Pause slideshow" : "Start slideshow"}
                className={`cursor-pointer rounded-full border p-2 ${
                  slideshow
                    ? "border-champagne bg-champagne/20 text-champagne-light"
                    : "border-white/15 text-white/85 hover:border-champagne"
                }`}
              >
                {slideshow ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleFavorite(photo.id);
                  onTrack?.("favorite", photo.title);
                }}
                aria-label="Toggle favorite"
                className="cursor-pointer rounded-full border border-white/15 p-2 text-white/85 hover:border-muted-rose"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isFavorite(photo.id) ? "fill-muted-rose text-muted-rose" : ""
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share photograph"
                className="cursor-pointer rounded-full border border-white/15 p-2 text-white/85 hover:border-champagne"
              >
                <Share2 className="h-4 w-4" />
              </button>
              {allowDownloads && (
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label="Download photograph"
                  className="cursor-pointer rounded-full border border-white/15 p-2 text-white/85 hover:border-champagne"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowInfo((s) => !s)}
                aria-label="Toggle photograph info"
                className="hidden sm:inline-flex cursor-pointer rounded-full border border-white/15 p-2 text-white/85 hover:border-champagne"
              >
                <Info className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close lightbox"
                className="ml-1 cursor-pointer rounded-full border border-white/25 bg-white/10 p-2 text-white hover:bg-champagne hover:text-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Image Stage */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden px-2 sm:px-16 py-4 select-none"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = e.changedTouches[0].clientX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) > 48 && zoom === 1) {
                if (delta < 0) goNext();
                else goPrev();
              }
            }}
          >
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photograph"
              className="hidden sm:flex absolute left-5 z-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/40 p-3 text-white hover:border-champagne hover:text-champagne-light"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.div
              key={photo.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: zoom }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-h-full max-w-full flex items-center justify-center"
              onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 1.75))}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={photo.title}
                className="max-h-[78vh] max-w-[92vw] sm:max-w-[82vw] object-contain shadow-2xl"
              />
            </motion.div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next photograph"
              className="hidden sm:flex absolute right-5 z-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/40 p-3 text-white hover:border-champagne hover:text-champagne-light"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {toast && (
              <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 border border-champagne/40 bg-charcoal/90 px-4 py-2 text-xs uppercase tracking-[0.2em] text-champagne-light">
                {toast}
              </div>
            )}
          </div>

          {/* Info Drawer / Bottom Caption */}
          <div className="border-t border-white/10 px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-white/70">
            <p className="max-w-2xl truncate">
              {photo.caption || `Captured with care for ${coupleDisplay}.`}
            </p>
            {(showInfo || photo.camera) && (
              <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.16em] text-champagne-light/85">
                {photo.photographer && <span>{photo.photographer}</span>}
                {photo.camera && <span className="hidden sm:inline">{photo.camera}</span>}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


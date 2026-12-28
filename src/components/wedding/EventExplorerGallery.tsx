"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  Film,
  Grid,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  List,
  Lock,
  Rows3,
  ScanFace,
  Search,
  Share2,
  X,
} from "lucide-react";
import type { GalleryLayout, PhotoItem, WeddingEvent } from "@/lib/types";
import { cn, shareContent, triggerDownload } from "@/lib/utils";
import { EditorialReveal, MaskedHeading } from "@/components/wedding/RevealFrame";

type ViewMode = GalleryLayout | "grid";
type GridSize = "large" | "medium" | "compact";
type SortMode = "order" | "newest" | "title";

const GRID_COLUMNS: Record<GridSize, string> = {
  large: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
  medium: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3",
  compact: "grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2",
};

const MASONRY_COLUMNS: Record<GridSize, string> = {
  large: "columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4",
  medium: "columns-2 sm:columns-3 lg:columns-4 gap-3.5 space-y-3.5",
  compact: "columns-2 sm:columns-4 lg:columns-6 gap-2.5 space-y-2.5",
};

const PAGE_SIZE_BY_MODE: Record<ViewMode, number> = {
  grid: 20,
  masonry: 20,
  index: 24,
  editorial: 12,
  asymmetric: 12,
  filmstrip: 24,
};

export default function EventExplorerGallery({
  slug,
  coupleDisplay,
  events,
  photos,
  videoCountByEvent,
  activeEventSlug,
  onSelectEvent,
  unlockedEvents,
  onUnlockEvent,
  favorites,
  onToggleFavorite,
  onOpenLightbox,
  onOpenFindMe,
  allowDownloads,
  allowCollectionDownload,
  onTrack,
}: {
  slug: string;
  coupleDisplay: string;
  events: WeddingEvent[];
  photos: PhotoItem[];
  videoCountByEvent: Record<string, number>;
  activeEventSlug: string;
  onSelectEvent: (eventSlug: string) => void;
  unlockedEvents: Set<string>;
  onUnlockEvent: (eventSlug: string) => void;
  favorites: Set<string>;
  onToggleFavorite: (photoId: string) => void;
  onOpenLightbox: (photos: PhotoItem[], index: number) => void;
  onOpenFindMe?: () => void;
  allowDownloads: boolean;
  allowCollectionDownload: boolean;
  onTrack?: (type: "gallery_view" | "download" | "share" | "favorite", label: string) => void;
}) {
  const enabledEvents = useMemo(
    () => events.filter((e) => e.enabled).sort((a, b) => a.order - b.order),
    [events]
  );

  const activeEvent =
    enabledEvents.find((e) => e.slug === activeEventSlug) ?? enabledEvents[0];

  const [layoutOverride, setLayoutOverride] = useState<ViewMode | null>(null);
  const [gridSize, setGridSize] = useState<GridSize>("medium");
  const [sortBy, setSortBy] = useState<SortMode>("order");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadedBatches, setLoadedBatches] = useState(1);
  const [eventPassword, setEventPassword] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  // All photos belonging to the selected event
  const rawEventPhotos = useMemo(() => {
    if (!activeEvent) return [];
    return photos.filter((p) => p.eventSlug === activeEvent.slug);
  }, [photos, activeEvent]);

  // Dynamic smart filter chips (auto-built from tags & people, capped cleanly)
  const filterChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of rawEventPhotos) {
      for (const label of [...(p.tags ?? []), ...(p.people ?? [])]) {
        const clean = label.trim();
        if (!clean || clean.toLowerCase() === activeEvent?.name.toLowerCase()) continue;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }, [rawEventPhotos, activeEvent]);

  const eventPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = rawEventPhotos.filter((p) => {
      if (onlyFavorites && !favorites.has(p.id)) return false;
      if (activeTag !== "all") {
        const hasTag =
          (p.tags ?? []).some((t) => t.toLowerCase() === activeTag.toLowerCase()) ||
          (p.people ?? []).some((person) => person.toLowerCase() === activeTag.toLowerCase());
        if (!hasTag) return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.caption || "").toLowerCase().includes(q) ||
        (p.photographer || "").toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q)) ||
        (p.people || []).some((person) => person.toLowerCase().includes(q))
      );
    });

    if (sortBy === "title") {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "newest") {
      return [...filtered].sort((a, b) => (b.takenAt || "").localeCompare(a.takenAt || "") || b.order - a.order);
    }
    return [...filtered].sort((a, b) => a.order - b.order);
  }, [rawEventPhotos, searchQuery, activeTag, onlyFavorites, favorites, sortBy]);

  // Default to Masonry so photo proportions stay natural & balanced
  const defaultLayout: ViewMode = "masonry";
  const effectiveLayout: ViewMode = layoutOverride || defaultLayout;

  const pageSize =
    effectiveLayout === "grid" || effectiveLayout === "masonry"
      ? gridSize === "compact"
        ? 28
        : gridSize === "large"
        ? 12
        : 20
      : PAGE_SIZE_BY_MODE[effectiveLayout];

  const visibleCount = Math.min(eventPhotos.length, loadedBatches * pageSize);
  const remainingCount = Math.max(0, eventPhotos.length - visibleCount);
  const visiblePhotos = eventPhotos.slice(0, visibleCount);
  const progressPct =
    eventPhotos.length > 0 ? Math.round((visibleCount / eventPhotos.length) * 100) : 0;

  const isLocked =
    activeEvent?.privacyMode === "private" && !unlockedEvents.has(activeEvent.slug);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || activeTag !== "all" || onlyFavorites;

  const clearFilters = () => {
    setSearchQuery("");
    setActiveTag("all");
    setOnlyFavorites(false);
    setLoadedBatches(1);
  };

  const handleLoadMore = () => {
    setLoadedBatches((b) => b + 1);
  };

  const handleSelectEvent = (evSlug: string) => {
    setLoadedBatches(1);
    setLayoutOverride(null);
    setActiveTag("all");
    setSearchQuery("");
    setOnlyFavorites(false);
    setEventPassword("");
    setPwError(null);
    onSelectEvent(evSlug);
    onTrack?.("gallery_view", `Opened ${evSlug} gallery`);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    setUnlocking(true);
    setPwError(null);
    try {
      const res = await fetch(`/api/weddings/${slug}/verify-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug: activeEvent.slug, password: eventPassword }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setPwError(err.error || "Incorrect passphrase");
      } else {
        onUnlockEvent(activeEvent.slug);
      }
    } catch {
      setPwError("Unable to verify right now.");
    } finally {
      setUnlocking(false);
    }
  };

  if (!activeEvent) return null;

  const canDownloadEvent = allowDownloads && activeEvent.allowDownloads;
  const videoCount =
    activeEvent.videoCountLabel ?? videoCountByEvent[activeEvent.slug] ?? 0;

  return (
    <section id="events" className="relative py-16 sm:py-20">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="pb-6 border-b border-charcoal/14">
          <EditorialReveal y={12}>
            <p className="editorial-kicker text-champagne-dark">
              Select a Function
            </p>
          </EditorialReveal>
          <MaskedHeading delay={0.06} className="mt-2">
            <h2 className="editorial-title text-5xl sm:text-6xl lg:text-7xl text-charcoal">
              Wedding Functions
            </h2>
          </MaskedHeading>
        </div>

        {/* Art-Directed Event Cover Cards Row (Swipeable on mobile, crisp strip on desktop) */}
        <div className="mt-8 flex gap-4 overflow-x-auto no-scrollbar pb-4 snap-x snap-mandatory">
          {enabledEvents.map((ev, idx) => {
            const active = ev.slug === activeEvent.slug;
            const evPhotoCount =
              ev.photoCountLabel ??
              photos.filter((p) => p.eventSlug === ev.slug).length;
            return (
              <button
                key={ev.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => handleSelectEvent(ev.slug)}
                className={cn(
                  "group relative shrink-0 w-[68vw] sm:w-[240px] lg:w-[210px] snap-start cursor-pointer text-left overflow-hidden rounded-[2px] border transition-colors duration-300",
                  active
                    ? "border-[#B8935A] shadow-md -translate-y-0.5"
                    : "border-rose-clay/75 opacity-88 hover:opacity-100 hover:border-[#B8935A]/65"
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-beige">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ev.coverImage}
                    alt={ev.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]"
                  />
                  <div
                    className={cn(
                      "absolute inset-0 transition-opacity duration-400",
                      active
                        ? "bg-gradient-to-t from-[#1E1916]/82 via-[#1E1916]/18 to-transparent opacity-100"
                        : "bg-gradient-to-t from-[#1E1916]/85 via-black/15 to-transparent opacity-85 group-hover:opacity-100"
                    )}
                  />
                  <span className="absolute top-2.5 left-2.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#D6BC91]">
                    0{idx + 1}
                  </span>
                  {ev.privacyMode === "private" && (
                    <Lock className="absolute top-2.5 right-2.5 h-3 w-3 text-[#D6BC91]" />
                  )}
                  <div className="absolute bottom-2.5 left-3 right-3 text-[#FAF7F0]">
                    <p className="font-serif text-xl leading-tight transition-transform duration-300 group-hover:-translate-y-0.5">
                      {ev.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#D6BC91]/90">
                      {ev.displayDate} · {evPhotoCount} photos
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "block h-[2px] w-full origin-left transition-transform duration-300",
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  )}
                  style={{ backgroundColor: ev.accentColor || "#B89A67" }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Event Feature Cover */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeEvent.slug}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="overflow-hidden rounded-[2px] gradient-burgundy-noir text-[#FAF7F0] shadow-[0_26px_70px_-24px_rgba(33,29,26,0.34)] border border-[#D6BC91]/25">
              <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[400px] lg:min-h-[480px]">
                <div className="relative lg:col-span-7 min-h-[260px] sm:min-h-[360px] overflow-hidden gpu-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeEvent.coverImage}
                    alt={`${activeEvent.name} at ${activeEvent.venue}`}
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-4 left-4 bg-ivory px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-charcoal">
                    {activeEvent.displayDate}
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between p-7 sm:p-11 bg-transparent">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-champagne-light">
                      {activeEvent.subtitle || "Ceremony Edition"}
                    </p>
                    <h3 className="mt-3 font-serif text-4xl sm:text-5xl font-normal text-ivory leading-tight">
                      {activeEvent.name}
                    </h3>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ivory/65">
                      {activeEvent.time} · {activeEvent.venue}
                    </p>
                    <p className="mt-6 text-sm leading-relaxed text-ivory/82">
                      {activeEvent.description}
                    </p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-ivory/15 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-5 font-mono text-[10px] uppercase tracking-[0.16em] text-ivory/80">
                      <span className="inline-flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-champagne-light" />
                        {eventPhotos.length} plates
                      </span>
                      {videoCount > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <Film className="h-3.5 w-3.5 text-champagne-light" />
                          {videoCount} reel{videoCount > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void shareContent({
                            title: `${activeEvent.name} · ${coupleDisplay}`,
                            text: activeEvent.description,
                            url: `${window.location.origin}/${slug}?event=${activeEvent.slug}`,
                          });
                          onTrack?.("share", `Shared ${activeEvent.name}`);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ivory/35 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ivory hover:bg-ivory/10 transition-colors"
                      >
                        <Share2 className="h-3 w-3" /> Share
                      </button>
                      {allowCollectionDownload && canDownloadEvent && !isLocked && (
                        <a
                          href={`/api/weddings/${slug}/download-zip?event=${activeEvent.slug}`}
                          onClick={() => onTrack?.("download", `ZIP ${activeEvent.name}`)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-champagne px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ivory hover:bg-ivory hover:text-charcoal transition-colors"
                        >
                          <Download className="h-3 w-3" /> Download All
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SCALABLE ALBUM TOOLBAR (Designed for 2 to 5,000+ Photos) */}
          <div
            id="gallery"
            className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 mt-12 scroll-mt-24"
          >
            {/* Row 1: Album Heading + Primary Quick Actions */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hairline">
              <div>
                <p className="editorial-kicker text-champagne-dark">
                  {activeEvent.name} Album
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <p className="font-serif text-3xl sm:text-4xl font-normal text-charcoal">
                    {eventPhotos.length.toLocaleString()}{" "}
                    {eventPhotos.length === 1 ? "Photo" : "Photos"}
                  </p>
                  {eventPhotos.length > pageSize && (
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                      Showing {visibleCount.toLocaleString()} of{" "}
                      {eventPhotos.length.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {!isLocked && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Find Me Face Search CTA */}
                  {onOpenFindMe && (
                    <button
                      type="button"
                      onClick={onOpenFindMe}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1E1916] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#FAF7F2] hover:bg-[#B8935A] hover:text-[#1E1916] transition-colors"
                    >
                      <ScanFace className="h-3.5 w-3.5" />
                      <span>Find My Photos</span>
                    </button>
                  )}

                  {/* Saved Favorites Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyFavorites((v) => !v);
                      setLoadedBatches(1);
                    }}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.16em] transition-colors",
                      onlyFavorites
                        ? "border-[#B89A67] bg-[#B89A67]/15 text-charcoal"
                        : "border-hairline bg-pure text-ink-muted hover:border-champagne hover:text-charcoal"
                    )}
                  >
                    <Heart
                      className={cn(
                        "h-3.5 w-3.5",
                        onlyFavorites && "fill-muted-rose text-muted-rose"
                      )}
                    />
                    <span>Saved</span>
                  </button>

                  {/* Sort Order */}
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortMode);
                      setLoadedBatches(1);
                    }}
                    aria-label="Sort photos"
                    className="h-9 cursor-pointer rounded-full border border-hairline bg-pure px-3.5 text-[10px] font-medium uppercase tracking-[0.14em] text-charcoal outline-none focus:border-champagne"
                  >
                    <option value="order">Album Order</option>
                    <option value="newest">Newest First</option>
                    <option value="title">Title A–Z</option>
                  </select>
                </div>
              )}
            </div>

            {/* Row 2: Smart Filter Chips + Search + View & Size Controls */}
            {!isLocked && (
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-4 border-b border-hairline">
                {/* Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTag("all");
                      setLoadedBatches(1);
                    }}
                    className={cn(
                      "shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] transition-colors",
                      activeTag === "all"
                        ? "bg-charcoal text-[#FAF7F0]"
                        : "bg-beige/70 text-ink-muted hover:text-charcoal"
                    )}
                  >
                    All
                  </button>
                  {filterChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setActiveTag(chip);
                        setLoadedBatches(1);
                      }}
                      className={cn(
                        "shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] transition-colors",
                        activeTag === chip
                          ? "bg-charcoal text-[#FAF7F0]"
                          : "bg-beige/70 text-ink-muted hover:text-charcoal"
                      )}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Search + Layout + Grid Size */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex flex-1 sm:flex-none items-center rounded-full border border-hairline bg-pure px-3.5 py-2 focus-within:border-champagne transition-colors">
                    <Search className="h-3.5 w-3.5 text-ink-muted mr-2 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setLoadedBatches(1);
                      }}
                      placeholder="Search photos, names..."
                      className="w-full sm:w-44 bg-transparent text-xs text-charcoal placeholder:text-ink-muted outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setLoadedBatches(1);
                        }}
                        aria-label="Clear search"
                        className="ml-1 cursor-pointer text-ink-muted hover:text-charcoal"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Photo Size Selector (visible in Masonry & Grid modes for 1,000+ photo browsing) */}
                  {(effectiveLayout === "masonry" || effectiveLayout === "grid") && (
                    <div
                      role="group"
                      aria-label="Photo size"
                      className="inline-flex items-center gap-0.5 rounded-full border border-hairline bg-pure p-1"
                    >
                      {(
                        [
                          { id: "large", label: "L" },
                          { id: "medium", label: "M" },
                          { id: "compact", label: "S" },
                        ] as const
                      ).map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          title={`${sz.id} thumbnails`}
                          onClick={() => {
                            setGridSize(sz.id);
                            setLoadedBatches(1);
                          }}
                          className={cn(
                            "h-7 w-7 cursor-pointer rounded-full font-mono text-[10px] font-medium transition-colors",
                            gridSize === sz.id
                              ? "bg-[#1E1916] text-[#FAF7F2]"
                              : "text-ink-muted hover:text-charcoal"
                          )}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* View Mode Switcher */}
                  <div
                    role="group"
                    aria-label="Gallery layout"
                    className="inline-flex items-center gap-0.5 rounded-full border border-hairline bg-pure p-1"
                  >
                    {(
                      [
                        { id: "editorial", label: "Spread", icon: LayoutTemplate },
                        { id: "grid", label: "Grid", icon: LayoutGrid },
                        { id: "masonry", label: "Masonry", icon: Grid },
                        { id: "filmstrip", label: "Strip", icon: Rows3 },
                        { id: "index", label: "List", icon: List },
                      ] as const
                    ).map((mode) => {
                      const Icon = mode.icon;
                      const active = effectiveLayout === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setLayoutOverride(mode.id);
                            setLoadedBatches(1);
                          }}
                          title={mode.label}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
                            active
                              ? "bg-charcoal text-[#FAF7F0]"
                              : "text-ink-muted hover:text-charcoal"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Private Gallery Gate */}
            {isLocked ? (
              <div className="my-12 mx-auto max-w-md lux-card p-8 text-center">
                <Lock className="mx-auto h-6 w-6 text-champagne" />
                <h4 className="mt-4 font-serif text-3xl font-normal text-charcoal">
                  Private Album
                </h4>
                <p className="mt-2 text-sm text-ink-muted">
                  The {activeEvent.name} photos are locked with a password. For the demo, enter{" "}
                  <code className="rounded bg-beige px-1.5 py-0.5 font-mono text-xs">FOREVER</code>.
                </p>
                <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-3">
                  <input
                    type="password"
                    value={eventPassword}
                    onChange={(e) => setEventPassword(e.target.value)}
                    placeholder="Enter album password"
                    className="lux-input"
                    required
                  />
                  {pwError && <p className="text-xs text-burgundy">{pwError}</p>}
                  <button
                    type="submit"
                    disabled={unlocking}
                    className="lux-btn-primary w-full"
                  >
                    {unlocking ? "Checking..." : "Unlock Album"}
                  </button>
                </form>
              </div>
            ) : eventPhotos.length === 0 ? (
              <div className="py-16 text-center rounded-[8px] border border-dashed border-hairline mt-8 bg-pure/70">
                <p className="font-serif text-2xl text-charcoal">
                  {hasActiveFilters ? "No matching photos found" : "No photos uploaded yet"}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {hasActiveFilters
                    ? "Try a different search word or clear your filters."
                    : "Upload photos from the Studio Dashboard to add them here."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 lux-btn-outline px-5 py-2 text-[10px]"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            ) : effectiveLayout === "index" ? (
              /* Clean Fast List View (Scales cleanly to 1000s of photos) */
              <div className="mt-6 divide-y divide-hairline rounded-[8px] border border-hairline bg-pure overflow-hidden">
                {visiblePhotos.map((photo, idx) => {
                  const isFav = favorites.has(photo.id);
                  return (
                    <div
                      key={photo.id}
                      onClick={() => onOpenLightbox(eventPhotos, idx)}
                      className="group grid grid-cols-12 items-center gap-3 sm:gap-4 px-4 py-3 cursor-pointer hover:bg-ivory transition-colors"
                    >
                      <span className="col-span-2 sm:col-span-1 font-mono text-[11px] text-champagne-dark tabular-nums">
                        #{(idx + 1).toString().padStart(2, "0")}
                      </span>
                      <div className="col-span-3 sm:col-span-2 h-12 sm:h-14 overflow-hidden rounded-[3px] bg-beige">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-5 min-w-0">
                        <p className="font-serif text-lg text-charcoal truncate group-hover:text-burgundy transition-colors">
                          {photo.title}
                        </p>
                        <p className="text-xs text-ink-muted truncate hidden sm:block">
                          {photo.caption}
                        </p>
                      </div>
                      <div className="hidden md:block md:col-span-2 font-mono text-[10px] text-ink-muted uppercase tracking-[0.1em] truncate">
                        {photo.photographer || "Studio"}
                      </div>
                      <div
                        className="col-span-2 flex items-center justify-end gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onToggleFavorite(photo.id);
                            onTrack?.("favorite", photo.title);
                          }}
                          aria-label="Save photo"
                          className="cursor-pointer rounded-full p-1.5 text-ink-muted hover:text-muted-rose"
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4",
                              isFav && "fill-muted-rose text-muted-rose"
                            )}
                          />
                        </button>
                        {canDownloadEvent && (
                          <button
                            type="button"
                            onClick={() => {
                              void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                              onTrack?.("download", photo.title);
                            }}
                            aria-label="Download photo"
                            className="cursor-pointer rounded-full p-1.5 text-ink-muted hover:text-charcoal hidden sm:inline-flex"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : effectiveLayout === "grid" ? (
              /* Balanced Responsive Grid — crisp, proportionate thumbnails for 2 to 5,000+ photos */
              <div className={cn("mt-6 grid", GRID_COLUMNS[gridSize])}>
                {visiblePhotos.map((photo, idx) => (
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    index={idx}
                    compact={gridSize === "compact"}
                    className={gridSize === "compact" ? "aspect-square" : "aspect-[4/3]"}
                    isFav={favorites.has(photo.id)}
                    canDownload={canDownloadEvent}
                    onOpen={() => onOpenLightbox(eventPhotos, idx)}
                    onToggleFav={() => {
                      onToggleFavorite(photo.id);
                      onTrack?.("favorite", photo.title);
                    }}
                    onDownload={() => {
                      void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                      onTrack?.("download", photo.title);
                    }}
                  />
                ))}
              </div>
            ) : effectiveLayout === "filmstrip" ? (
              <div className="mt-6 flex gap-4 overflow-x-auto no-scrollbar pb-4 snap-x snap-mandatory">
                {visiblePhotos.map((photo, idx) => (
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    index={idx}
                    className="min-w-[76vw] sm:min-w-[44vw] lg:min-w-[28vw] max-w-[380px] aspect-[4/3] snap-center shrink-0"
                    isFav={favorites.has(photo.id)}
                    canDownload={canDownloadEvent}
                    onOpen={() => onOpenLightbox(eventPhotos, idx)}
                    onToggleFav={() => {
                      onToggleFavorite(photo.id);
                      onTrack?.("favorite", photo.title);
                    }}
                    onDownload={() => {
                      void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                      onTrack?.("download", photo.title);
                    }}
                  />
                ))}
              </div>
            ) : effectiveLayout === "masonry" ? (
              <div className={cn("mt-6", MASONRY_COLUMNS[gridSize])}>
                {visiblePhotos.map((photo, idx) => (
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    index={idx}
                    compact={gridSize === "compact"}
                    className="break-inside-avoid w-full"
                    naturalAspect
                    isFav={favorites.has(photo.id)}
                    canDownload={canDownloadEvent}
                    onOpen={() => onOpenLightbox(eventPhotos, idx)}
                    onToggleFav={() => {
                      onToggleFavorite(photo.id);
                      onTrack?.("favorite", photo.title);
                    }}
                    onDownload={() => {
                      void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                      onTrack?.("download", photo.title);
                    }}
                  />
                ))}
              </div>
            ) : visiblePhotos.length === 1 ? (
              /* Smart Count-Aware Spread: Single Photo (sized gracefully, never giant) */
              <div className="mt-6 max-w-xl mx-auto">
                <PhotoTile
                  photo={visiblePhotos[0]}
                  index={0}
                  className="aspect-[3/2]"
                  isFav={favorites.has(visiblePhotos[0].id)}
                  canDownload={canDownloadEvent}
                  onOpen={() => onOpenLightbox(eventPhotos, 0)}
                  onToggleFav={() => {
                    onToggleFavorite(visiblePhotos[0].id);
                    onTrack?.("favorite", visiblePhotos[0].title);
                  }}
                  onDownload={() => {
                    void triggerDownload(
                      visiblePhotos[0].url,
                      `${visiblePhotos[0].eventSlug}-${visiblePhotos[0].order}.jpg`
                    );
                    onTrack?.("download", visiblePhotos[0].title);
                  }}
                />
              </div>
            ) : visiblePhotos.length === 2 ? (
              /* Smart Count-Aware Spread: Compact Balanced Diptych */
              <div className="mt-6 max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                {visiblePhotos.map((photo, idx) => (
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    index={idx}
                    className="aspect-[4/3]"
                    isFav={favorites.has(photo.id)}
                    canDownload={canDownloadEvent}
                    onOpen={() => onOpenLightbox(eventPhotos, idx)}
                    onToggleFav={() => {
                      onToggleFavorite(photo.id);
                      onTrack?.("favorite", photo.title);
                    }}
                    onDownload={() => {
                      void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                      onTrack?.("download", photo.title);
                    }}
                  />
                ))}
              </div>
            ) : visiblePhotos.length === 3 ? (
              /* Smart Count-Aware Spread: Compact Balanced Triptych */
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                {visiblePhotos.map((photo, idx) => (
                  <PhotoTile
                    key={photo.id}
                    photo={photo}
                    index={idx}
                    className="aspect-[4/3]"
                    isFav={favorites.has(photo.id)}
                    canDownload={canDownloadEvent}
                    onOpen={() => onOpenLightbox(eventPhotos, idx)}
                    onToggleFav={() => {
                      onToggleFavorite(photo.id);
                      onTrack?.("favorite", photo.title);
                    }}
                    onDownload={() => {
                      void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                      onTrack?.("download", photo.title);
                    }}
                  />
                ))}
              </div>
            ) : (
              /* Smart Count-Aware Spread: 4+ Photos (proportionate heights, zero oversized banners) */
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-stretch">
                {visiblePhotos.map((photo, idx) => {
                  const pattern = idx % 4;
                  const spanClass =
                    pattern === 0
                      ? "lg:col-span-7 aspect-[3/2] lg:h-[310px] lg:aspect-auto"
                      : pattern === 1
                      ? "lg:col-span-5 aspect-[4/3] lg:h-[310px] lg:aspect-auto"
                      : pattern === 2
                      ? "lg:col-span-5 aspect-[4/3] lg:h-[290px] lg:aspect-auto"
                      : "lg:col-span-7 aspect-[3/2] lg:h-[290px] lg:aspect-auto";
                  return (
                    <PhotoTile
                      key={photo.id}
                      photo={photo}
                      index={idx}
                      className={spanClass}
                      isFav={favorites.has(photo.id)}
                      canDownload={canDownloadEvent}
                      onOpen={() => onOpenLightbox(eventPhotos, idx)}
                      onToggleFav={() => {
                        onToggleFavorite(photo.id);
                        onTrack?.("favorite", photo.title);
                      }}
                      onDownload={() => {
                        void triggerDownload(photo.url, `${photo.eventSlug}-${photo.order}.jpg`);
                        onTrack?.("download", photo.title);
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* Progressive Load More Button + Subtle Progress Indicator (built for 100s–10,000+ photos) */}
            {!isLocked && remainingCount > 0 && (
              <div className="mt-10 flex flex-col items-center gap-3.5">
                <div className="h-[2px] w-48 overflow-hidden rounded-full bg-hairline">
                  <div
                    className="h-full bg-[#B89A67] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted tabular-nums">
                  Showing {visibleCount.toLocaleString()} of {eventPhotos.length.toLocaleString()} photos
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    className="lux-btn-primary btn-sheen px-8 py-3 text-[11px]"
                  >
                    Load More Photos ({remainingCount.toLocaleString()} left)
                  </button>
                  {remainingCount > pageSize && remainingCount <= 200 && (
                    <button
                      type="button"
                      onClick={() => setLoadedBatches(Math.ceil(eventPhotos.length / pageSize))}
                      className="lux-btn-outline px-5 py-3 text-[10px]"
                    >
                      Show All
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function PhotoTile({
  photo,
  index,
  className,
  naturalAspect = false,
  compact = false,
  isFav,
  canDownload,
  onOpen,
  onToggleFav,
  onDownload,
}: {
  photo: PhotoItem;
  index: number;
  className?: string;
  naturalAspect?: boolean;
  compact?: boolean;
  isFav: boolean;
  canDownload: boolean;
  onOpen: () => void;
  onToggleFav: () => void;
  onDownload: () => void;
}) {
  return (
    <figure
      className={cn(
        "group relative overflow-hidden rounded-[4px] cursor-zoom-in bg-beige",
        className
      )}
      onClick={onOpen}
    >
      <div className={cn("relative overflow-hidden", naturalAspect ? "w-full" : "h-full w-full")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt={photo.title}
          loading="lazy"
          decoding="async"
          className={cn(
            "w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]",
            naturalAspect ? "h-auto" : "h-full"
          )}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/65 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

        {/* Quick Actions */}
        <div
          className={cn(
            "absolute flex items-center gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200",
            compact ? "top-1.5 right-1.5" : "top-3 right-3"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onToggleFav}
            aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
            className={cn(
              "cursor-pointer rounded-full bg-charcoal/75 text-ivory hover:bg-champagne transition-colors",
              compact ? "p-1.5" : "p-2"
            )}
          >
            <Heart
              className={cn(
                compact ? "h-3 w-3" : "h-3.5 w-3.5",
                isFav && "fill-muted-rose text-muted-rose"
              )}
            />
          </button>
          {canDownload && !compact && (
            <button
              type="button"
              onClick={onDownload}
              aria-label={`Download ${photo.title}`}
              className="cursor-pointer rounded-full bg-charcoal/75 p-2 text-ivory hover:bg-charcoal transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Clean Photo Caption (hidden in compact square tiles for effortless 1000+ scanning) */}
        {!compact && (
          <figcaption className="pointer-events-none absolute bottom-0 left-0 right-0 p-4 text-ivory opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-champagne-light">
              Photo #{(index + 1).toString().padStart(2, "0")}
            </p>
            <p className="font-serif text-lg sm:text-xl font-normal truncate">
              {photo.title}
            </p>
          </figcaption>
        )}
      </div>
    </figure>
  );
}

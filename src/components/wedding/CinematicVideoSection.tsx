"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { VideoItem } from "@/lib/types";
import { formatDuration, shareContent } from "@/lib/utils";
import { GoldRuleDraw, MaskedHeading } from "@/components/wedding/RevealFrame";

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

export default function CinematicVideoSection({
  videos,
  coupleDisplay,
  onTrack,
}: {
  videos: VideoItem[];
  coupleDisplay: string;
  onTrack?: (type: "film_play" | "share", label: string) => void;
}) {
  const [activeId, setActiveId] = useState(videos[0]?.id ?? "");
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const playerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const activeIndex = Math.max(
    0,
    videos.findIndex((v) => v.id === activeId)
  );
  const activeVideo = videos[activeIndex] ?? videos[0];

  // Reset state cleanly on film switch
  useEffect(() => {
    setPlaying(false);
    setBuffering(false);
    setCurrentTime(0);
  }, [activeId]);

  // Pause video automatically when scrolled out of view
  useEffect(() => {
    const host = playerRef.current;
    if (!host) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) {
          setPlaying(false);
          videoElRef.current?.pause();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(host);
    return () => io.disconnect();
  }, []);

  // Sync fullscreen state with native browser Esc exit
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Cinema Reel preview clock when no external MP4 stream is attached
  useEffect(() => {
    if (!playing || !activeVideo || activeVideo.videoUrl) return;
    const stepSec = 0.2 * speed;
    const id = window.setInterval(() => {
      setCurrentTime((t) => {
        if (t + stepSec >= activeVideo.durationSec) {
          setPlaying(false);
          return 0;
        }
        return t + stepSec;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [playing, activeVideo, speed]);

  // Sync playback rate & volume to real HTML5 video when present
  useEffect(() => {
    if (!videoElRef.current) return;
    videoElRef.current.playbackRate = speed;
    videoElRef.current.volume = volume;
    videoElRef.current.muted = muted;
  }, [speed, volume, muted]);

  const reelFrames = useMemo(
    () =>
      activeVideo?.reelFrames?.length
        ? activeVideo.reelFrames
        : activeVideo
        ? [activeVideo.posterUrl]
        : [],
    [activeVideo]
  );

  if (!activeVideo) return null;

  const duration = Math.max(1, activeVideo.durationSec);
  const progress = Math.min(100, (currentTime / duration) * 100);
  const frameIndex = Math.min(
    reelFrames.length - 1,
    Math.floor((currentTime / duration) * reelFrames.length)
  );
  const activeFrame = reelFrames[frameIndex];

  // Active chapter calculation
  let activeChapterLabel = activeVideo.chapters[0]?.label || "Opening";
  for (const ch of activeVideo.chapters) {
    if (currentTime >= ch.timeSec) activeChapterLabel = ch.label;
  }

  // Alternating Ken Burns motion vector so each cut feels cinematographically directed
  const kbVariant = frameIndex % 4;
  const kbInitial =
    kbVariant === 0
      ? { opacity: 0.2, scale: 1.02, x: "0%" }
      : kbVariant === 1
      ? { opacity: 0.2, scale: 1.09, x: "-1.5%" }
      : kbVariant === 2
      ? { opacity: 0.2, scale: 1.08, x: "1.5%" }
      : { opacity: 0.2, scale: 1.01, x: "0%" };
  const kbAnimate = playing
    ? kbVariant === 0
      ? { opacity: 1, scale: 1.09, x: "0%" }
      : kbVariant === 1
      ? { opacity: 1, scale: 1.03, x: "1.2%" }
      : kbVariant === 2
      ? { opacity: 1, scale: 1.03, x: "-1.2%" }
      : { opacity: 1, scale: 1.1, x: "0%" }
    : { opacity: 1, scale: 1.01, x: "0%" };

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(duration, sec));
    setCurrentTime(clamped);
    if (activeVideo.videoUrl && videoElRef.current) {
      videoElRef.current.currentTime = clamped;
    }
  };

  const togglePlay = () => {
    if (activeVideo.videoUrl && videoElRef.current) {
      if (playing) {
        videoElRef.current.pause();
        setPlaying(false);
      } else {
        void videoElRef.current.play();
        setPlaying(true);
        onTrack?.("film_play", activeVideo.title);
      }
      return;
    }
    const next = !playing;
    setPlaying(next);
    if (next) onTrack?.("film_play", activeVideo.title);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (!next && volume === 0) setVolume(0.75);
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    setSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
  };

  const goFilm = (dir: -1 | 1) => {
    const nextIdx = (activeIndex + dir + videos.length) % videos.length;
    setActiveId(videos[nextIdx].id);
  };

  const toggleFullscreen = async () => {
    if (!playerRef.current) return;
    if (!document.fullscreenElement) {
      await playerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleShareFilm = async () => {
    const res = await shareContent({
      title: `${activeVideo.title} · ${coupleDisplay}`,
      text: activeVideo.description,
      url: `${window.location.origin}${window.location.pathname}#films`,
    });
    onTrack?.("share", activeVideo.title);
    if (res === "copied" || res === "shared") {
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    }
  };

  const handleTimelineHover = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime(ratio * duration);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      seekTo(currentTime + 10);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      seekTo(currentTime - 10);
    } else if (e.key.toLowerCase() === "m") {
      toggleMute();
    } else if (e.key.toLowerCase() === "f") {
      void toggleFullscreen();
    }
  };

  return (
    <section
      id="films"
      className="relative surface-cinema py-16 sm:py-24 text-[#FAF7F2] scroll-mt-16 overflow-hidden border-y border-[#B8935A]/18"
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Clean Minimal Dark-Room Header */}
        <div className="pb-7 border-b border-[#D6C2B2]/16 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[12px] tracking-[0.08em] text-[#B8935A]">
              Cinema Films Suite
            </p>
            <MaskedHeading delay={0.04} className="mt-2">
              <h2 className="editorial-title text-4xl sm:text-6xl lg:text-[4.25rem] text-[#FAF7F2]">
                Watch the Celebrations
              </h2>
            </MaskedHeading>
          </div>
          <p className="text-xs text-[#FAF7F2]/55 max-w-xs leading-relaxed">
            Private screening room with chapters, speed controls, and fullscreen viewing.
          </p>
        </div>

        {/* Clean Static Dark-Room Bezel (zero scale animation / zero repaint during scroll) */}
        <div className="mt-8">
          <div className="rounded-[2px] border border-[#D6C2B2]/18 bg-[#0A0908] p-2 sm:p-3">
          <div
            ref={playerRef}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            aria-label={`Film theater playing ${activeVideo.title}`}
            className="relative overflow-hidden bg-black outline-none focus-visible:ring-1 focus-visible:ring-[#D6BC91]/60"
          >
            {/* Widescreen 16:9 Stage */}
            <div
              className="relative aspect-[16/9] w-full overflow-hidden cursor-pointer select-none"
              onClick={togglePlay}
              onDoubleClick={() => void toggleFullscreen()}
            >
              {activeVideo.videoUrl ? (
                <video
                  ref={videoElRef}
                  src={activeVideo.videoUrl}
                  poster={activeVideo.posterUrl}
                  preload="metadata"
                  muted={muted}
                  playsInline
                  onWaiting={() => setBuffering(true)}
                  onCanPlay={() => setBuffering(false)}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onEnded={() => setPlaying(false)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`${activeVideo.id}-${frameIndex}`}
                    src={activeFrame}
                    alt={activeVideo.title}
                    decoding="async"
                    initial={kbInitial}
                    animate={kbAnimate}
                    exit={{ opacity: 0.15 }}
                    transition={{
                      opacity: { duration: 0.85, ease: "easeInOut" },
                      scale: { duration: playing ? 16 : 0.7, ease: "easeOut" },
                      x: { duration: playing ? 16 : 0.7, ease: "easeOut" },
                    }}
                    className="h-full w-full object-cover gpu-frame"
                  />
                </AnimatePresence>
              )}

              {/* Subtle Anamorphic Letterbox Bars while playing */}
              <div
                className={`pointer-events-none absolute top-0 left-0 right-0 bg-[#0A0708] transition-all duration-700 ease-out ${
                  playing ? "h-[5.5%]" : "h-0"
                }`}
              />
              <div
                className={`pointer-events-none absolute bottom-0 left-0 right-0 bg-[#0A0708] transition-all duration-700 ease-out ${
                  playing ? "h-[5.5%]" : "h-0"
                }`}
              />

              {/* Subtle Photographic Vignette */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C080A]/88 via-transparent to-[#0C080A]/45" />

              {/* Top Overlay Strip */}
              <div
                className="absolute top-4 sm:top-6 left-4 sm:left-6 right-4 sm:right-6 flex items-center justify-between gap-3 z-10"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#D6BC91]/35 bg-[#120C0F]/72 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FAF7F0]">
                    <Film className="h-3 w-3 text-[#D6BC91]" />
                    Reel {(activeIndex + 1).toString().padStart(2, "0")} · {activeVideo.quality}
                  </span>
                  {playing && (
                    <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#120C0F]/65 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6BC91]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D6BC91] animate-pulse" />
                      {activeChapterLabel}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleShareFilm()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D6BC91]/35 bg-[#120C0F]/72 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#FAF7F0] hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="h-3 w-3 text-[#D6BC91]" /> Shared
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3 w-3" /> Share
                    </>
                  )}
                </button>
              </div>

              {/* Buffering Indicator */}
              {buffering && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <Loader2 className="h-10 w-10 animate-spin text-[#D6BC91]" />
                </div>
              )}

              {/* Idle Center Title & Play Seal */}
              <AnimatePresence>
                {!playing && !buffering && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.35 }}
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6"
                  >
                    <span className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border border-[#B8935A]/80 bg-[#0F0D0C]/70 text-[#FAF7F2] shadow-[0_0_50px_rgba(184,147,90,0.2)] transition-transform duration-500">
                      <Play className="h-7 w-7 sm:h-8 sm:w-8 translate-x-0.5" />
                    </span>
                    <p className="mt-6 font-serif text-3xl sm:text-5xl lg:text-6xl font-light tracking-[-0.015em] text-[#FAF7F0] drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
                      {activeVideo.title}
                    </p>
                    <p className="mt-2.5 text-[11px] uppercase tracking-[0.28em] text-[#D6BC91]">
                      {activeVideo.subtitle} · {activeVideo.durationLabel}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Playing Corner Title */}
              {playing && !activeVideo.videoUrl && (
                <div className="pointer-events-none absolute top-14 sm:top-16 left-5 sm:left-8">
                  <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#D6BC91]/90">
                    Screening · Frame {frameIndex + 1} / {reelFrames.length}
                  </p>
                  <p className="font-serif italic text-xl sm:text-2xl text-[#FAF7F0]/95">
                    {activeVideo.title}
                  </p>
                </div>
              )}

              {/* Bottom Control Deck */}
              <div
                className="absolute bottom-0 left-0 right-0 z-10 px-4 sm:px-7 pb-4 pt-12 bg-gradient-to-t from-[#0B0709]/96 via-[#0B0709]/65 to-transparent"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Timeline with Hover Preview Time & Chapter Tick Marks */}
                <div
                  ref={timelineRef}
                  onMouseMove={handleTimelineHover}
                  onMouseLeave={() => setHoverTime(null)}
                  className="relative flex items-center gap-3 group/timeline"
                >
                  <span className="font-mono text-[11px] tabular-nums text-[#FAF7F0]/85 w-11">
                    {formatDuration(currentTime)}
                  </span>

                  <div className="relative flex-1 h-5 flex items-center">
                    {/* Hover timestamp pill */}
                    {hoverTime !== null && (
                      <span
                        style={{ left: `${(hoverTime / duration) * 100}%` }}
                        className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-[#FAF7F0] px-1.5 py-0.5 font-mono text-[9px] text-[#211D1A] shadow"
                      >
                        {formatDuration(hoverTime)}
                      </span>
                    )}

                    {/* Track */}
                    <div className="relative h-[3px] w-full rounded-full bg-white/20 transition-all group-hover/timeline:h-[5px]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#B89A67] to-[#EAD7B6]"
                        style={{ width: `${progress}%` }}
                      />
                      {/* Chapter Marker Ticks */}
                      {activeVideo.chapters.map((ch) => (
                        <span
                          key={ch.label}
                          title={ch.label}
                          style={{ left: `${(ch.timeSec / duration) * 100}%` }}
                          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2 w-[2px] bg-[#FAF7F0]/80"
                        />
                      ))}
                    </div>

                    <input
                      type="range"
                      aria-label="Seek film timeline"
                      min={0}
                      max={duration}
                      step={0.5}
                      value={currentTime}
                      onChange={(e) => seekTo(Number(e.target.value))}
                      className="absolute inset-0 w-full opacity-0 cursor-pointer"
                    />
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-[#FAF7F0]/65 w-11 text-right">
                    {activeVideo.durationLabel}
                  </span>
                </div>

                {/* Transport Buttons Row */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => seekTo(currentTime - 10)}
                      aria-label="Rewind 10 seconds"
                      className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-full border border-white/20 p-2 text-[#FAF7F0]/80 hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={playing ? "Pause film" : "Play film"}
                      className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[#B8935A]/75 bg-[#1E1916]/80 p-2.5 text-[#FAF7F2] hover:bg-[#B8935A] hover:text-[#0F0D0C] transition-colors"
                    >
                      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => seekTo(currentTime + 10)}
                      aria-label="Forward 10 seconds"
                      className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-full border border-white/20 p-2 text-[#FAF7F0]/80 hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>

                    {/* Volume Control */}
                    <div className="flex items-center gap-2 ml-1">
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted ? "Unmute" : "Mute"}
                        className="cursor-pointer rounded-full border border-white/20 p-2 text-[#FAF7F0]/80 hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
                      >
                        {muted || volume === 0 ? (
                          <VolumeX className="h-3.5 w-3.5" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <input
                        type="range"
                        aria-label="Volume"
                        min={0}
                        max={1}
                        step={0.05}
                        value={muted ? 0 : volume}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVolume(v);
                          if (v > 0 && muted) setMuted(false);
                        }}
                        className="hidden sm:block w-16 accent-[#D6BC91] cursor-pointer"
                      />
                    </div>

                    {/* Chapter Pills */}
                    <div className="hidden xl:flex items-center gap-1.5 ml-3">
                      {activeVideo.chapters.map((ch) => {
                        const isCur = activeChapterLabel === ch.label;
                        return (
                          <button
                            key={ch.label}
                            type="button"
                            onClick={() => seekTo(ch.timeSec)}
                            className={`cursor-pointer rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                              isCur
                                ? "border-[#D6BC91] bg-[#D6BC91]/20 text-[#D6BC91]"
                                : "border-white/15 text-[#FAF7F0]/70 hover:border-[#D6BC91] hover:text-[#D6BC91]"
                            }`}
                          >
                            {ch.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={cycleSpeed}
                      aria-label="Change playback speed"
                      className="cursor-pointer rounded-full border border-white/20 px-3 py-1.5 font-mono text-[10px] text-[#FAF7F0]/85 hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
                    >
                      {speed}×
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      aria-label="Toggle fullscreen"
                      className="cursor-pointer rounded-full border border-[#D6BC91]/35 p-2 text-[#FAF7F0] hover:border-[#D6BC91] hover:text-[#D6BC91] transition-colors"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4" />
                      ) : (
                        <Maximize2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Now Screening Info Bar + Prev / Next Film Controls */}
        <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-[#D6BC91]/18">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeVideo.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#D6BC91]">
                Now Screening · {activeIndex + 1} of {videos.length} · {activeVideo.subtitle}
              </p>
              <h3 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-[#FAF7F0]">
                {activeVideo.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#FAF7F0]/72">
                {activeVideo.description}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => goFilm(-1)}
              aria-label="Previous film"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D6BC91]/35 text-[#FAF7F0] hover:bg-[#D6BC91] hover:text-[#211D1A] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goFilm(1)}
              aria-label="Next film"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D6BC91]/35 text-[#FAF7F0] hover:bg-[#D6BC91] hover:text-[#211D1A] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Chapter Row */}
        <div className="mt-5 flex xl:hidden gap-2 overflow-x-auto no-scrollbar pb-1">
          {activeVideo.chapters.map((ch) => {
            const isCur = activeChapterLabel === ch.label;
            return (
              <button
                key={ch.label}
                type="button"
                onClick={() => seekTo(ch.timeSec)}
                className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  isCur
                    ? "border-[#D6BC91] bg-[#D6BC91]/20 text-[#D6BC91]"
                    : "border-white/18 text-[#FAF7F0]/75"
                }`}
              >
                {ch.label} · {formatDuration(ch.timeSec)}
              </button>
            );
          })}
        </div>

        {/* Film Collection Grid — lightweight native hover cards (zero nested whileInView/staggerChildren) */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {videos.map((vid, idx) => {
            const active = vid.id === activeVideo.id;
            return (
              <button
                key={vid.id}
                type="button"
                onClick={() => setActiveId(vid.id)}
                className={`group flex flex-col cursor-pointer text-left transition-opacity duration-200 ${
                  active ? "opacity-100" : "opacity-80 hover:opacity-100"
                }`}
              >
                <div
                  className={`relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border transition-colors duration-200 bg-[#171311] ${
                    active ? "border-[#B8935A]" : "border-white/15 group-hover:border-[#B8935A]/60"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={vid.posterUrl}
                    alt={vid.title}
                    width={640}
                    height={400}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F0D0C]/75 via-transparent to-black/20" />

                  <span className="absolute top-2.5 left-2.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#DFC8A2]">
                    {(idx + 1).toString().padStart(2, "0")}
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 rounded-sm bg-[#0F0D0C]/85 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#FAF7F2]">
                    {vid.durationLabel}
                  </span>

                  <span
                    className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
                      active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    }`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#B8935A] bg-[#0F0D0C]/85 text-[#FAF7F2]">
                      {active && playing ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-[1px]" />
                      )}
                    </span>
                  </span>
                </div>

                <div className="mt-3.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-serif text-xl font-normal text-[#FAF7F2] leading-snug">
                      {vid.title}
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#DFC8A2]/78 mt-1">
                      {active ? (playing ? "Now Playing" : "Selected") : vid.subtitle}
                    </p>
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#FAF7F2]/45 shrink-0 mt-1">
                    {vid.quality}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <GoldRuleDraw className="mx-auto mt-10 w-40 opacity-60" />
      </div>
    </section>
  );
}

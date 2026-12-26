"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import AudioAmbience from "@/components/AudioAmbience";

interface CinematicIntroProps {
  brideName: string;
  groomName: string;
  displayDate: string;
  location: string;
  venue: string;
  heroImage: string;
  onEnter: () => void;
}

/**
 * Quiet, minimal, timeless luxury Intro Page.
 * Inspired by Aman Resorts & Vogue editorial print covers:
 * full-bleed photograph, generous breathing room, refined typography, zero clutter.
 */
export default function CinematicIntro({
  brideName,
  groomName,
  displayDate,
  location,
  venue,
  heroImage,
  onEnter,
}: CinematicIntroProps) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handleEnter = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onEnter, 520);
  };

  return (
    <motion.section
      id="intro-screen"
      aria-label={`${groomName} and ${brideName} wedding welcome`}
      initial={{ opacity: 1 }}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#181412] text-[#FAF7F0]"
    >
      {/* Full-bleed photograph with gentle breathing settle */}
      <motion.img
        src={heroImage}
        alt={`${groomName} and ${brideName} at ${venue}`}
        decoding="async"
        initial={{ scale: 1.06, opacity: 0.85 }}
        animate={{ scale: leaving ? 1.04 : 1.0, opacity: 1 }}
        transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 h-full w-full object-cover object-center gpu-frame"
      />

      {/* Soft cinematic scrim — calm readability, natural warmth */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#181412]/80 via-[#181412]/20 to-[#181412]/38" />

      {/* Minimal top bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-12 sm:pt-9"
      >
        <span className="font-serif text-base sm:text-lg tracking-[0.26em] text-[#FAF7F0]/90">
          FOREVER
        </span>
        <div className="flex items-center gap-4">
          <AudioAmbience variant="dark" label={false} />
          <button
            type="button"
            onClick={handleEnter}
            className="cursor-pointer text-[11px] uppercase tracking-[0.22em] text-[#FAF7F0]/75 hover:text-[#FAF7F0] transition-colors"
          >
            Skip
          </button>
        </div>
      </motion.div>

      {/* Quiet, perfectly proportioned editorial center/bottom focus */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-14 sm:pb-20 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="text-[11px] uppercase tracking-[0.3em] text-[#E6D5B8]"
        >
          {displayDate} · {location}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 font-serif text-6xl sm:text-8xl lg:text-[8.6rem] font-light leading-[0.94] tracking-[-0.02em] text-[#FAF7F0]"
        >
          {groomName}
          <span className="mx-3 sm:mx-5 italic font-normal text-[#DFC8A2]">
            &amp;
          </span>
          {brideName}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 text-xs sm:text-sm tracking-[0.14em] text-[#FAF7F0]/80"
        >
          {venue}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.88, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9 sm:mt-11"
        >
          <button
            type="button"
            onClick={handleEnter}
            className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#FAF7F0] px-9 py-3.5 text-[11px] font-medium uppercase tracking-[0.24em] text-[#181412] transition-all duration-300 hover:bg-[#DFC8A2]"
          >
            <span>Enter Memories</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </motion.div>
      </div>
    </motion.section>
  );
}

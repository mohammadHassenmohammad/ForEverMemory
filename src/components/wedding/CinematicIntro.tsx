"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import AudioAmbience from "@/components/AudioAmbience";
import Magnet from "@/components/react-bits/Magnet";
import { ArchitecturalOverlay } from "@/components/ui/MotionCards";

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
 * Refined editorial opening curtain with architectural light sweep and hairline geometry.
 * Zero leaf/petal particles — pure luxury typography, motion pacing, and composition.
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
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#1E1916] text-[#FAF7F2]"
    >
      {/* Full-bleed photograph with gentle settle */}
      <motion.img
        src={heroImage}
        alt={`${groomName} and ${brideName} at ${venue}`}
        decoding="async"
        initial={{ scale: 1.05, opacity: 0.84 }}
        animate={{ scale: leaving ? 1.03 : 1.0, opacity: 1 }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 h-full w-full object-cover object-center gpu-frame"
      />

      {/* Soft cinematic scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0F0D0C]/86 via-[#1E1916]/26 to-[#0F0D0C]/44" />

      {/* Clean architectural grid + subtle champagne light + drawn corner framing */}
      <ArchitecturalOverlay accent="#DFC8A2" className="z-[2]" />

      {/* Minimal top bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.16 }}
        className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-12 sm:pt-9"
      >
        <span className="font-serif text-base sm:text-lg tracking-[0.14em] text-[#FAF7F2]/92">
          ForEver<span className="italic text-[#DFC8A2]">Memory</span>
        </span>
        <div className="flex items-center gap-4">
          <AudioAmbience variant="dark" label={false} />
          <button
            type="button"
            onClick={handleEnter}
            className="cursor-pointer text-[11px] uppercase tracking-[0.2em] text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors"
          >
            Skip
          </button>
        </div>
      </motion.div>

      {/* Editorial Invitation Curtain Centerpiece */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-14 sm:pb-20 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="text-[11px] uppercase tracking-[0.26em] text-[#DFC8A2]"
        >
          {displayDate} · {location}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 font-serif text-6xl sm:text-8xl lg:text-[8.4rem] font-light leading-[0.94] tracking-[-0.02em] text-[#FAF7F2]"
        >
          {groomName}
          <span className="mx-3 sm:mx-5 italic font-normal text-[#DFC8A2]">
            &amp;
          </span>
          {brideName}
        </motion.h1>

        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 0.75 }}
          transition={{ duration: 0.75, delay: 0.56, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-6 h-px w-24 bg-[#D6C2B2]"
        />

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.64, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 text-xs sm:text-sm tracking-[0.12em] text-[#FAF7F2]/80"
        >
          {venue}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9 sm:mt-11 flex justify-center"
        >
          <Magnet padding={48} magnetStrength={5} maxOffset={6} scale={1.02}>
            <button
              type="button"
              onClick={handleEnter}
              className="btn-sheen group inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#FAF7F2] px-9 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#1E1916] transition-all duration-300 hover:bg-[#DFC8A2]"
            >
              <span>Open Memories</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </Magnet>
        </motion.div>
      </div>
    </motion.section>
  );
}

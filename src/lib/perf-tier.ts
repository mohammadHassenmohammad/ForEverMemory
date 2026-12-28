"use client";

export type PerfTier = "high" | "standard" | "low";

/**
 * Lightweight client-only device performance tier detector.
 * Never guesses 120Hz; lets requestAnimationFrame synchronize naturally with the display.
 */
export function detectPerfTier(): PerfTier {
  if (typeof window === "undefined") return "standard";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return "low";

  const width = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;

  if (width < 768 || cores <= 4 || memory <= 4) return "low";
  if (cores >= 8 && memory >= 8 && width >= 1280) return "high";
  return "standard";
}


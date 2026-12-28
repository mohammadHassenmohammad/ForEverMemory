"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView } from "framer-motion";
import {
  EASE_DECISIVE,
  VIEWPORT_ONCE,
  cardChild,
  cardMedia,
  cardOrchestrator,
} from "@/lib/motion";

/**
 * Complete animated card container.
 * Orchestrates container entry followed automatically by nested AnimatedCardPart / AnimatedCardMedia elements
 * so cards feel alive as cohesive objects rather than static boxes beneath animated headings.
 */
export function AnimatedCard({
  children,
  index = 0,
  className = "",
  interactive = false,
  onClick,
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}) {
  return (
    <motion.div
      variants={cardOrchestrator}
      custom={index}
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      whileHover={interactive ? { y: -3 } : undefined}
      transition={interactive ? { duration: 0.22, ease: EASE_DECISIVE } : undefined}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Nested element (icon, heading, text, badge, metric, CTA) sequenced inside AnimatedCard. */
export function AnimatedCardPart({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={cardChild} className={className}>
      {children}
    </motion.div>
  );
}

/** Nested visual/photo container sequenced cleanly inside AnimatedCard. */
export function AnimatedCardMedia({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={cardMedia} className={`overflow-hidden ${className}`}>
      {children}
    </motion.div>
  );
}

/**
 * Smooth GPU-friendly count-up number metric triggered once when visible in viewport.
 * Respects prefers-reduced-motion by snapping straight to the final value.
 */
export function AnimatedCounter({
  value,
  duration = 0.9,
  suffix = "",
  className = "",
}: {
  value: number;
  duration?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const [display, setDisplay] = useState(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!inView || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || value === 0) {
      setDisplay(value);
      return;
    }

    const controls = animate(0, value, {
      duration,
      ease: EASE_DECISIVE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value, duration]);

  // Keep synced if underlying data updates after initial count-up
  useEffect(() => {
    if (hasAnimatedRef.current) setDisplay(value);
  }, [value]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

/**
 * Subtle static framing for dark hero & opening curtain screens.
 * Zero decorative grid lines, zero particles, zero continuous background animation.
 */
export function ArchitecturalOverlay({
  accent = "#DFC8A2",
  className = "",
}: {
  accent?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ contain: "strict" }}
    >
      {/* Subtle static corner hairline framing */}
      <span
        className="absolute top-6 left-6 sm:top-9 sm:left-9 h-px w-10 opacity-35"
        style={{ backgroundColor: accent }}
      />
      <span
        className="absolute top-6 left-6 sm:top-9 sm:left-9 w-px h-10 opacity-35"
        style={{ backgroundColor: accent }}
      />
      <span
        className="absolute bottom-6 right-6 sm:bottom-9 sm:right-9 h-px w-10 opacity-35"
        style={{ backgroundColor: accent }}
      />
      <span
        className="absolute bottom-6 right-6 sm:bottom-9 sm:right-9 w-px h-10 opacity-35"
        style={{ backgroundColor: accent }}
      />
    </div>
  );
}


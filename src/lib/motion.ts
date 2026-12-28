/**
 * ForEverMemory — Unified Motion Design System
 * Shared timing tokens, natural easing curves, and coordinated card choreography variants.
 * All animations strictly animate GPU-composited properties (transform, opacity).
 */

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
export const EASE_DECISIVE = [0.16, 1, 0.3, 1] as const;
export const EASE_SETTLE = [0.25, 0.9, 0.3, 1] as const;

export const TIMING = {
  micro: 0.16,       // 120–200ms
  hover: 0.2,        // 150–220ms
  card: 0.52,        // 400–650ms
  section: 0.65,     // 500–750ms
  dashboard: 0.78,   // 600–900ms
  dramatic: 0.96,    // 800–1200ms
} as const;

export const VIEWPORT_ONCE = { once: true, amount: "some" } as const;

/**
 * Complete Card Choreography:
 * Parent container enters first, then orchestrates its children cleanly
 * (visual/icon → heading → description → metric → CTA) via staggerChildren.
 */
export const cardOrchestrator = {
  hidden: { opacity: 0, y: 22, scale: 0.985 },
  visible: (delayIndex = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: TIMING.card,
      delay: Math.min(delayIndex * 0.06, 0.32),
      ease: EASE_EDITORIAL,
      when: "beforeChildren" as const,
      staggerChildren: 0.065,
    },
  }),
};

/** Coordinated child element inside an AnimatedCard */
export const cardChild = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: EASE_EDITORIAL,
    },
  },
};

/** Media frame inside a card: crisp settle + gentle opacity lift */
export const cardMedia = {
  hidden: { opacity: 0, scale: 1.045 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: EASE_EDITORIAL,
    },
  },
};

/** Sequential workflow / timeline item entrance */
export const timelineRow = {
  hidden: { opacity: 0, x: -18 },
  visible: (idx = 0) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: TIMING.section,
      delay: Math.min(idx * 0.07, 0.36),
      ease: EASE_EDITORIAL,
      staggerChildren: 0.055,
    },
  }),
};

/** Tab / panel view transitions in Studio & modals */
export const panelSwap = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: EASE_EDITORIAL },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2, ease: EASE_SETTLE },
  },
};

/** Crisp modal dialog spring-like editorial settle */
export const modalDialog = {
  initial: { opacity: 0, y: 18, scale: 0.97 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.32, ease: EASE_DECISIVE },
  },
  exit: {
    opacity: 0,
    y: 12,
    scale: 0.98,
    transition: { duration: 0.18, ease: EASE_SETTLE },
  },
};

/** Horizontal line / divider draw */
export const ruleDraw = {
  hidden: { scaleX: 0, opacity: 0 },
  visible: (delay = 0.08) => ({
    scaleX: 1,
    opacity: 1,
    transition: { duration: 0.68, delay, ease: EASE_EDITORIAL },
  }),
};


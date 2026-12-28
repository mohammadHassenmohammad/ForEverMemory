"use client";

import { motion } from "framer-motion";

/**
 * Pure-GPU staggered hero typography reveal (transform + opacity only).
 */
export function BlurText({
  text,
  className = "",
  delay = 0.06,
  step = 0.055,
  as = "h1",
}: {
  text: string;
  className?: string;
  delay?: number;
  step?: number;
  as?: "h1" | "h2" | "p" | "span";
}) {
  const words = text.split(" ");
  const Tag = motion[as];

  return (
    <Tag
      initial="hidden"
      animate="visible"
      aria-label={text}
      className={className}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="inline-block mr-[0.26em]"
          variants={{
            hidden: { opacity: 0, y: 16 },
            visible: {
              opacity: 1,
              y: 0,
              transition: {
                duration: 0.55,
                delay: delay + idx * step,
                ease: [0.22, 1, 0.36, 1],
              },
            },
          }}
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
}

/**
 * Clean static image frame — zero continuous scroll-linked parallax calculations
 * so native mouse-wheel, trackpad, and mobile touch scrolling stay completely responsive.
 */
export function ParallaxImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** @deprecated unused; natural static framing preferred for smooth native scrolling */
  offset?: number;
  priority?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={`h-full w-full object-cover object-center ${imgClassName}`}
      />
    </div>
  );
}

/**
 * Lightweight GPU-only scroll reveal (opacity + small translate).
 */
export function FadeContent({
  children,
  className = "",
  delay = 0,
  y = 18,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.56, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered reveal item for galleries, timelines, and editorial lists.
 */
export function StaggerItem({
  children,
  index = 0,
  className = "",
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.48,
        delay: Math.min(index * 0.045, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

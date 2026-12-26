"use client";

import { useEffect, useState } from "react";

function computeDurationParts(targetIso: string) {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const isElapsed = now >= target;
  const diff = Math.abs(now - target);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  const approxMonths = Math.floor(days / 30.4375);

  return { days, hours, minutes, seconds, approxMonths, isElapsed };
}

/**
 * Context-aware wedding timer:
 * - For delivered weddings (past date): shows live "TIME MARRIED — SINCE THE VOWS".
 * - For upcoming studio websites (future date): shows "DAYS REMAINING".
 */
export default function WeddingCountdown({
  targetDateISO,
  location,
}: {
  targetDateISO: string;
  location: string;
}) {
  const [parts, setParts] = useState<ReturnType<typeof computeDurationParts> | null>(null);

  useEffect(() => {
    const tick = () => setParts(computeDurationParts(targetDateISO));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetDateISO]);

  if (!parts) {
    return (
      <div className="grid grid-cols-4 gap-3 sm:gap-8 max-w-3xl mx-auto">
        {["Days", "Hours", "Minutes", "Seconds"].map((label) => (
          <div key={label} className="text-center border-y border-charcoal/14 py-5">
            <div className="font-serif text-4xl sm:text-6xl font-normal text-charcoal">--</div>
            <div className="mt-1 editorial-kicker text-ink-muted">{label}</div>
          </div>
        ))}
      </div>
    );
  }

  const units = [
    { value: parts.days, label: "Days" },
    { value: parts.hours, label: "Hours" },
    { value: parts.minutes, label: "Minutes" },
    { value: parts.seconds, label: "Seconds" },
  ];

  return (
    <div className="text-center">
      <p className="editorial-kicker text-champagne mb-3">
        {parts.isElapsed
          ? `Married Since 18 February 2026 · ${parts.approxMonths} Months in ${location}`
          : `Countdown to the Vows · ${location}`}
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-8 max-w-3xl mx-auto">
        {units.map((u) => (
          <div
            key={u.label}
            className="relative border-y border-charcoal/18 py-5 sm:py-7 text-center"
          >
            <div className="font-serif text-3xl sm:text-6xl lg:text-7xl font-normal tabular-nums text-charcoal">
              {u.value.toString().padStart(2, "0")}
            </div>
            <div className="mt-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.22em] text-champagne">
              {u.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

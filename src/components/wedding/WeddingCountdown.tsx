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
 * - For delivered weddings (past date): shows live "Married Since" elapsed time using the wedding's real displayDate.
 * - For upcoming studio websites (future date): shows live countdown to the vows.
 */
export default function WeddingCountdown({
  targetDateISO,
  displayDate,
  location,
}: {
  targetDateISO: string;
  displayDate?: string;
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
          <div key={label} className="text-center border-y border-rose-clay/80 py-6">
            <div className="font-serif text-4xl sm:text-6xl font-light text-charcoal">--</div>
            <div className="mt-1.5 text-[11px] tracking-[0.14em] text-ink-muted">{label}</div>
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

  const dateLabel = displayDate || new Date(targetDateISO).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="text-center">
      <p className="text-[12px] tracking-[0.06em] text-champagne-dark mb-4">
        {parts.isElapsed
          ? `Married since ${dateLabel} · ${parts.approxMonths} ${parts.approxMonths === 1 ? "month" : "months"} · ${location}`
          : `Counting down to ${dateLabel} · ${location}`}
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-8 max-w-3xl mx-auto">
        {units.map((u) => (
          <div
            key={u.label}
            className="relative border-y border-rose-clay py-5 sm:py-7 text-center"
          >
            <div className="font-serif text-3xl sm:text-6xl lg:text-7xl font-light tabular-nums text-charcoal">
              {u.value.toString().padStart(2, "0")}
            </div>
            <div className="mt-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-taupe">
              {u.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

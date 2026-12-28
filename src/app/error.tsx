"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center text-charcoal">
      <p className="editorial-kicker text-champagne">A Brief Intermission</p>
      <h1 className="mt-4 font-serif text-5xl sm:text-6xl font-light tracking-[-0.02em]">
        Something paused.
      </h1>
      <div className="rose-divider my-6 w-20" />
      <p className="max-w-md text-sm leading-relaxed text-ink-muted">
        We couldn&apos;t load this memory right now. Please try refreshing or returning to the main showcase.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className="lux-btn-primary btn-sheen">
          Try Again
        </button>
        <Link href="/" className="lux-btn-outline">
          Return Home
        </Link>
      </div>
    </div>
  );
}

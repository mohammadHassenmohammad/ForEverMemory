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
      <p className="editorial-kicker text-champagne-dark">A Brief Intermission</p>
      <h1 className="mt-3 font-serif text-5xl font-light">Something paused.</h1>
      <p className="mt-3 max-w-md text-sm text-ink-muted">
        We couldn&apos;t load this memory right now. Please try refreshing the page or returning home.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="cursor-pointer bg-charcoal px-6 py-3 text-xs uppercase tracking-[0.22em] text-ivory hover:bg-champagne-dark"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="border border-charcoal/20 px-6 py-3 text-xs uppercase tracking-[0.22em] text-charcoal hover:border-champagne"
        >
          Home
        </Link>
      </div>
    </div>
  );
}


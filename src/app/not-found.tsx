import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center text-charcoal">
      <p className="editorial-kicker text-champagne-dark">404 · Heirloom Not Found</p>
      <h1 className="mt-3 font-serif text-6xl font-light">This chapter wasn&apos;t found.</h1>
      <p className="mt-3 max-w-md text-sm text-ink-muted">
        The wedding URL may be private, unpublished, or mistyped.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link
          href="/arjun-weds-priya"
          className="bg-champagne px-6 py-3 text-xs uppercase tracking-[0.22em] text-charcoal hover:bg-champagne-dark hover:text-white"
        >
          Visit Arjun &amp; Priya
        </Link>
        <Link
          href="/"
          className="border border-charcoal/20 px-6 py-3 text-xs uppercase tracking-[0.22em] text-charcoal hover:border-champagne"
        >
          FOREVER Home
        </Link>
      </div>
    </div>
  );
}


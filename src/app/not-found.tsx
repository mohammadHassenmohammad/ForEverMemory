import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center text-charcoal">
      <p className="editorial-kicker text-champagne">404 · Edition Not Found</p>
      <h1 className="mt-4 font-serif text-5xl sm:text-7xl font-light tracking-[-0.02em]">
        This chapter wasn&apos;t found.
      </h1>
      <div className="rose-divider my-6 w-20" />
      <p className="max-w-md text-sm leading-relaxed text-ink-muted">
        The wedding address may be private, unpublished, or mistyped.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Link href="/arjun-weds-priya" className="lux-btn-primary btn-sheen">
          Visit Arjun &amp; Priya
        </Link>
        <Link href="/" className="lux-btn-outline">
          ForEverMemory Home
        </Link>
      </div>
    </div>
  );
}

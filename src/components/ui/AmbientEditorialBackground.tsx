"use client";

/**
 * Clean luxury tonal background using the ivory, linen, espresso and champagne palette.
 * Zero decorative grid lines, zero particles, zero animated background blobs.
 */
export default function AmbientEditorialBackground({
  variant = "light",
  className = "",
}: {
  variant?: "light" | "warm" | "cinema";
  /** @deprecated unused; decorative motes and grids are removed */
  withMotes?: boolean;
  /** @deprecated unused; decorative grids are removed */
  withGrid?: boolean;
  className?: string;
}) {
  const isCinema = variant === "cinema";
  const isWarm = variant === "warm";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ contain: "strict" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: isCinema
            ? "radial-gradient(ellipse at 50% 0%, rgba(184,147,90,0.08) 0%, transparent 62%)"
            : isWarm
            ? "radial-gradient(ellipse at 18% 20%, rgba(214,194,178,0.28) 0%, transparent 58%), radial-gradient(ellipse at 85% 85%, rgba(184,147,90,0.1) 0%, transparent 56%)"
            : "radial-gradient(ellipse at 12% 10%, rgba(242,236,225,0.65) 0%, transparent 58%), radial-gradient(ellipse at 88% 88%, rgba(214,194,178,0.22) 0%, transparent 58%)",
        }}
      />
    </div>
  );
}

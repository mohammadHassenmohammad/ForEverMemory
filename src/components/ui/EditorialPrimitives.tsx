import { cn } from "@/lib/utils";

/** Thin rose-clay editorial rule for magazine rhythm and visual breathing room. */
export function RoseDivider({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rose-divider w-full", className)} />;
}

/**
 * Editorial section header guided by frontend-design principles:
 * restrained upright serif display, sentence-case lead context, zero template clutter.
 */
export function EditorialSectionHeader({
  eyebrow,
  title,
  italicAccent,
  description,
  align = "left",
  dark = false,
  className,
}: {
  eyebrow?: string;
  title: string;
  italicAccent?: string;
  description?: string;
  align?: "left" | "center";
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl",
        className
      )}
    >
      {eyebrow && (
        <p
          className={cn(
            "text-[13px] tracking-[0.02em]",
            dark ? "text-[#DFC8A2]" : "text-taupe"
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          "mt-2 font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-light leading-[1.06] tracking-[-0.02em]",
          dark ? "text-[#FAF7F2]" : "text-charcoal"
        )}
      >
        {title}
        {italicAccent ? ` ${italicAccent}` : null}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-sm sm:text-[15px] leading-[1.72] max-w-[62ch]",
            align === "center" && "mx-auto",
            dark ? "text-[#FAF7F2]/72" : "text-ink-muted"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
